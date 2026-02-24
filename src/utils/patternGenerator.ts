import { BufferGeometry } from 'three';
import { initBooleanEngine } from './booleanEngine';

// ── Helpers ──────────────────────────────────────────────────────────

const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);

/**
 * Given a previous stitch count and new stitch count, produce a
 * human-readable crochet instruction with distributed inc/dec.
 *
 * E.g. prev 18 → cur 24 → "(3 sc, inc) x 6"
 */
function formatChangeRound(prev: number, cur: number): string {
    const diff = cur - prev;
    if (diff === 0) return `${cur} sc`;

    const absDiff = Math.abs(diff);
    const type = diff > 0 ? 'inc' : 'dec';

    const repeats = gcd(prev, absDiff);
    const sliceSize = prev / repeats;           // original stitches per repeat
    const opsPerRepeat = absDiff / repeats;     // inc or dec operations per repeat

    // How many original stitches does each operation consume?
    // inc: 1 stitch → 2 stitches (consumes 1)
    // dec: 2 stitches → 1 stitch (consumes 2)
    const consumed = diff > 0 ? opsPerRepeat : opsPerRepeat * 2;
    const scCount = sliceSize - consumed;

    if (scCount < 0 || repeats < 1) {
        // Fallback for extreme changes
        return `${cur} sc (${absDiff} ${type})`;
    }

    // Distribute operations evenly among the sc within the repeat
    if (opsPerRepeat > 1 && scCount > 0) {
        const scPerOp = Math.floor(scCount / opsPerRepeat);
        const extraSc = scCount % opsPerRepeat;

        const unit = scPerOp === 0
            ? type
            : scPerOp === 1
                ? `sc, ${type}`
                : `${scPerOp} sc, ${type}`;
        let content = `(${unit}) x ${opsPerRepeat}`;
        if (extraSc > 0) {
            content += `, ${extraSc === 1 ? 'sc' : `${extraSc} sc`}`;
        }
        return repeats > 1 ? `(${content}) x ${repeats}` : content;
    }

    // Simple single-op repeat: "(2 sc, inc) x 6"
    const opStr = opsPerRepeat > 1 ? `${opsPerRepeat} ${type}` : type;
    if (scCount === 0) {
        return repeats > 1 ? `(${opStr}) x ${repeats}` : opStr;
    }
    const scStr = scCount === 1 ? 'sc' : `${scCount} sc`;
    const inner = `${scStr}, ${opStr}`;
    return repeats > 1 ? `(${inner}) x ${repeats}` : inner;
}

// ── Island detection for topology awareness ──────────────────────────

interface Island {
    perimeter: number;
    centroid: [number, number];
}

interface SliceData {
    z: number;
    islands: Island[];
}

/**
 * Extracts per-slice island information from the manifold.
 */
function extractSlices(
    patternManifold: any,
    minZ: number,
    maxZ: number,
    rowHeight: number,
): SliceData[] {
    const slices: SliceData[] = [];

    for (let z = minZ; z < maxZ; z += rowHeight) {
        const section = patternManifold.slice(z + rowHeight * 0.5);
        const polygons = section.toPolygons();
        const islands: Island[] = [];

        for (const poly of polygons) {
            if (poly.length < 3) continue;

            let perimeter = 0;
            let sumX = 0;
            let sumY = 0;

            for (let i = 0; i < poly.length; i++) {
                const p1 = poly[i] as any;
                const p2 = poly[(i + 1) % poly.length] as any;
                const dx = p2[0] - p1[0];
                const dy = p2[1] - p1[1];
                perimeter += Math.sqrt(dx * dx + dy * dy);
                sumX += p1[0];
                sumY += p1[1];
            }

            if (perimeter > 0.1) {
                islands.push({
                    perimeter,
                    centroid: [sumX / poly.length, sumY / poly.length],
                });
            }
        }

        slices.push({ z, islands });
        section.delete();
    }

    return slices;
}

// ── Branch tracking ──────────────────────────────────────────────────

interface Branch {
    name: string;
    /** Target stitch count per round (from physical slices) */
    targetCounts: number[];
}

/**
 * Walks slices bottom-to-top, tracking separate islands via centroid
 * proximity. When an island appears that can't be matched to an
 * existing branch, a new branch is started.
 */
function buildBranches(slices: SliceData[], unitsPerStitch: number): Branch[] {
    const branches: Branch[] = [];
    let activeTrackers: { branch: Branch; lastCentroid: [number, number] }[] = [];

    for (const slice of slices) {
        const remaining = [...slice.islands];
        const nextTrackers: typeof activeTrackers = [];

        // Try to match each active branch to the nearest island in this slice
        for (const tracker of activeTrackers) {
            let bestIdx = -1;
            let bestDist = Infinity;
            for (let i = 0; i < remaining.length; i++) {
                const dx = remaining[i].centroid[0] - tracker.lastCentroid[0];
                const dy = remaining[i].centroid[1] - tracker.lastCentroid[1];
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < bestDist && dist < 0.5) {
                    bestDist = dist;
                    bestIdx = i;
                }
            }

            if (bestIdx !== -1) {
                const island = remaining.splice(bestIdx, 1)[0];
                const stitches = Math.max(6, Math.round(island.perimeter / unitsPerStitch));
                tracker.branch.targetCounts.push(stitches);
                nextTrackers.push({ branch: tracker.branch, lastCentroid: island.centroid });
            }
            // else: branch ended at this height
        }

        // Unmatched islands → new branches
        for (const island of remaining) {
            const stitches = Math.max(6, Math.round(island.perimeter / unitsPerStitch));
            const branch: Branch = {
                name: `Branch ${branches.length + 1}`,
                targetCounts: [stitches],
            };
            branches.push(branch);
            nextTrackers.push({ branch, lastCentroid: island.centroid });
        }

        activeTrackers = nextTrackers;
    }

    return branches;
}

// ── Pattern formatting for a single branch ───────────────────────────

function formatBranch(branch: Branch, branchIndex: number, totalBranches: number): string[] {
    const lines: string[] = [];

    if (totalBranches > 1) {
        lines.push(`### ${branch.name}`);
        if (branchIndex > 0) {
            lines.push('_Reattach yarn at the opening for this branch._');
        }
        lines.push('');
    }

    // Build raw rounds: walk through targetCounts, but limit
    // inc/dec to ±6 per round so the shape grows naturally.
    const rawRounds: { stitches: number; changed: boolean }[] = [];
    let current = 6; // magic ring

    for (const target of branch.targetCounts) {
        if (target !== current) {
            const diff = target - current;
            const step = Math.sign(diff) * Math.min(6, Math.abs(diff));
            current += step;
            rawRounds.push({ stitches: current, changed: true });
        } else {
            rawRounds.push({ stitches: current, changed: false });
        }
    }

    // Closing: gradually decrease back to 6
    while (current > 6) {
        const step = Math.min(6, current - 6);
        current -= step;
        rawRounds.push({ stitches: current, changed: true });
    }

    // Format into instructions
    lines.push('Rnd 1: 6 sc in Magic Ring [6]');
    let prev = 6;
    let rnd = 2;
    let stuffed = false;
    let i = 0;

    while (i < rawRounds.length) {
        const row = rawRounds[i];

        // Stuffing reminder
        if (!stuffed && row.stitches <= 12 && i > rawRounds.length * 0.6) {
            lines.push('');
            lines.push('> **Stuff the piece firmly at this point.**');
            lines.push('');
            stuffed = true;
        }

        // Group consecutive identical no-change rounds
        if (!row.changed) {
            let count = 1;
            while (
                i + count < rawRounds.length &&
                !rawRounds[i + count].changed &&
                rawRounds[i + count].stitches === row.stitches
            ) {
                count++;
            }
            if (count > 1) {
                lines.push(
                    `Rnds ${rnd}-${rnd + count - 1}: ${row.stitches} sc (${count} rounds) [${row.stitches}]`,
                );
                rnd += count;
                i += count;
                continue;
            }
        }

        // Format this round
        const text = row.changed ? formatChangeRound(prev, row.stitches) : `${row.stitches} sc`;
        lines.push(`Rnd ${rnd}: ${text} [${row.stitches}]`);
        prev = row.stitches;
        rnd++;
        i++;
    }

    lines.push('Fasten off and weave in ends.', '');
    return lines;
}

// ── Main entry point ─────────────────────────────────────────────────

export async function generateCrochetPattern(
    geometry: BufferGeometry,
    pieceName?: string,
): Promise<string> {
    const module = await initBooleanEngine();
    const { Manifold } = module;

    const posAttr = geometry.getAttribute('position');
    const indexAttr = geometry.index;
    if (!posAttr || !indexAttr) return 'Error: Invalid Geometry';

    const mesh = new module.Mesh({
        vertProperties: new Float32Array(posAttr.array),
        triVerts: new Uint32Array(indexAttr.array),
        numProp: 3,
    });
    mesh.merge();

    const manifold = new Manifold(mesh);
    // Rotate so Three.js Y-up becomes Manifold Z-up for slicing
    const patternManifold = manifold.rotate([90, 0, 0]);
    const bounds = patternManifold.boundingBox();
    const minZ = bounds.min[2];
    const maxZ = bounds.max[2];

    if (maxZ - minZ <= 0) {
        manifold.delete();
        patternManifold.delete();
        return `Error: "${pieceName || 'Object'}" has no height.`;
    }

    // Configuration
    const rowHeight = 0.05;
    const unitsPerStitch = 0.12;

    // 1. Slice the model
    const slices = extractSlices(patternManifold, minZ, maxZ, rowHeight);
    patternManifold.delete();
    manifold.delete();

    if (slices.length === 0) return 'Error: No slices detected.';

    // 2. Build branches (topology tracking)
    const branches = buildBranches(slices, unitsPerStitch);
    if (branches.length === 0) return 'Error: No crochetable sections found.';

    // If there's only one branch, give it the piece name
    if (branches.length === 1) {
        branches[0].name = pieceName || 'Main Body';
    }

    // 3. Format each branch
    const output: string[] = [
        `## Piece: ${pieceName || 'Unnamed Piece'}`,
        '',
    ];

    if (branches.length > 1) {
        output.push(
            `> This piece has **${branches.length} sections** that are worked separately.`,
            '',
        );
    }

    branches.forEach((branch, idx) => {
        output.push(...formatBranch(branch, idx, branches.length));
    });

    return output.join('\n');
}
