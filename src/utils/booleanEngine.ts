import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute } from 'three';
import initInternalManifold from 'manifold-3d';

let manifoldModule: any = null;

export async function initBooleanEngine() {
    if (manifoldModule) return manifoldModule;
    manifoldModule = await initInternalManifold({
        locateFile: () => '/manifold.wasm'
    });
    manifoldModule.setup();
    return manifoldModule;
}

/**
 * Converts a Three.js BufferGeometry to a Manifold Mesh
 */
function threeToManifold(geometry: BufferGeometry, module: any) {
    // Ensure we have position and index
    const posAttr = geometry.getAttribute('position');
    const indexAttr = geometry.index;

    if (!posAttr || !indexAttr) {
        throw new Error('Geometry must have position and index');
    }

    const vertProperties = new Float32Array(posAttr.array);
    const triVerts = new Uint32Array(indexAttr.array);

    // Use the actual Mesh class from the module to allow calling .merge()
    const mesh = new module.Mesh({
        vertProperties,
        triVerts,
        numProp: 3
    });

    // Extremely important: Three.js primitives have duplicate vertices at seams.
    // merge() welds these together to make the mesh manifold.
    mesh.merge();

    return mesh;
}

/**
 * Converts a Manifold Mesh back to a Three.js BufferGeometry
 */
function manifoldToThree(manifoldMesh: any) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(manifoldMesh.vertProperties, 3));
    geometry.setIndex(new Uint32BufferAttribute(manifoldMesh.triVerts, 1));
    geometry.computeVertexNormals();
    return geometry;
}

export async function unionObjects(geometries: BufferGeometry[]) {
    const module = await initBooleanEngine();
    const { Manifold } = module;

    let resultManifold = null;

    for (const geom of geometries) {
        const mesh = threeToManifold(geom, module);
        const manifold = new Manifold(mesh);

        if (!resultManifold) {
            resultManifold = manifold;
        } else {
            const mergedManifold: any = Manifold.union(resultManifold, manifold);
            resultManifold.delete();
            manifold.delete();
            resultManifold = mergedManifold;
        }
    }

    if (!resultManifold) return null;

    const resultMesh = resultManifold.getMesh();
    const resultGeom = manifoldToThree(resultMesh);

    resultManifold.delete();

    return resultGeom;
}
