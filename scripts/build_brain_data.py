#!/usr/bin/env python3
"""
Build the compact brain geometry used by the web app.

Source data: FreeSurfer's `fsaverage` template subject (as distributed with
MNE-Python via `mne.datasets.fetch_fsaverage`).

  * Cortex: left/right pial + inflated surfaces, downsampled to the ico6
    icosahedral subdivision (the first 40,962 fsaverage vertices *are* ico6).
  * Per-vertex attributes: sulcal depth (shading), Desikan-Killiany atlas
    label (aparc), Yeo 2011 7-network label and FreeSurfer Brodmann-area labels.
  * Subcortical structures + cerebellum + brainstem: marching cubes on the
    fsaverage `aseg.mgz` segmentation, smoothed and decimated.

Everything is written in FreeSurfer surface-RAS millimetres (~MNI305 space),
so MNI coordinates from the literature can be used directly in the app.

Usage:
    python scripts/build_brain_data.py <fsaverage_dir> <out_dir>
"""
import gzip
import json
import sys
from pathlib import Path

import fast_simplification
import nibabel as nib
import numpy as np
import trimesh
from scipy import ndimage
from skimage import measure

ICO6 = 40962
POS_SCALE = 0.02  # mm per int16 step

BA_LABELS = ["V1", "V2", "MT", "BA44", "BA45", "BA4a", "BA4p", "BA6",
             "BA3a", "BA3b", "BA1", "BA2"]

# aseg label ids -> structure name, target triangle count, smoothing sigma (voxels)
SUBCORTICAL = [
    ("cerebellum", "B", [7, 8, 46, 47], 26000, 1.1),
    ("brainstem", "B", [16], 7000, 1.0),
    ("thalamus", "L", [10], 2600, 0.9),
    ("thalamus", "R", [49], 2600, 0.9),
    ("caudate", "L", [11], 2000, 0.8),
    ("caudate", "R", [50], 2000, 0.8),
    ("putamen", "L", [12], 2200, 0.8),
    ("putamen", "R", [51], 2200, 0.8),
    ("pallidum", "L", [13], 1200, 0.8),
    ("pallidum", "R", [52], 1200, 0.8),
    ("hippocampus", "L", [17], 2600, 0.8),
    ("hippocampus", "R", [53], 2600, 0.8),
    ("amygdala", "L", [18], 1600, 0.8),
    ("amygdala", "R", [54], 1600, 0.8),
    ("accumbens", "L", [26], 900, 0.8),
    ("accumbens", "R", [58], 900, 0.8),
    ("ventraldc", "L", [28], 1800, 0.9),
    ("ventraldc", "R", [60], 1800, 0.9),
]


def index_entry(blob, shared, tris):
    """Both hemispheres use the same ico6 triangulation: store it once."""
    key = tris.tobytes()
    if key not in shared:
        shared[key] = blob.add_delta16(tris.astype(np.int64), 1)
    return shared[key]


class Blob:
    def __init__(self):
        self.parts = []
        self.size = 0

    def add(self, arr: np.ndarray, kind: str):
        arr = np.ascontiguousarray(arr)
        off = self.size
        b = arr.tobytes()
        self.parts.append(b)
        self.size += len(b)
        pad = (-self.size) % 4
        if pad:
            self.parts.append(b"\0" * pad)
            self.size += pad
        return {"offset": off, "type": kind, "length": int(arr.size)}

    def add_delta16(self, arr: np.ndarray, stride: int):
        """uint16 modular deltas (per `stride` interleaved component), byte-shuffled.

        Decode: unshuffle the low/high byte planes, then out[i] = out[i-stride] + d[i] (mod 2^16).
        Roughly halves the gzipped size of positions and triangle indices.
        """
        a = np.ascontiguousarray(arr).astype(np.int64).ravel()
        prev = np.zeros_like(a)
        prev[stride:] = a[:-stride]
        d = ((a - prev) % 65536).astype("<u2")
        planes = d.view(np.uint8).reshape(-1, 2).T.copy()
        e = self.add(planes.ravel(), "delta16")
        e["length"] = int(a.size)
        e["stride"] = stride
        return e

    def bytes(self):
        return b"".join(self.parts)


def q_pos(p):
    q = np.round(p / POS_SCALE)
    assert np.abs(q).max() < 32767
    return q.astype("<i2").reshape(-1, 3)


def cortex(fs: Path, hemi: str, blob: Blob, shared: dict):
    h = hemi.lower() + "h"
    pial, tris = nib.freesurfer.read_geometry(fs / "surf" / f"{h}.pial")
    infl, _ = nib.freesurfer.read_geometry(fs / "surf" / f"{h}.inflated")
    from mne.surface import _get_ico_surface
    ico_tris = _get_ico_surface(6)["tris"].astype(np.int64)
    assert ico_tris.max() < ICO6
    pial = pial[:ICO6]
    infl = infl[:ICO6]

    # Orient triangles outward (consistent with FreeSurfer winding on pial).
    m = trimesh.Trimesh(pial, ico_tris, process=False)
    if m.volume < 0:
        ico_tris = ico_tris[:, ::-1]

    # Place the inflated surface beside the midline instead of overlapping
    # the other hemisphere, and match the pial surface's y/z centre.
    infl = infl.copy()
    if hemi == "L":
        infl[:, 0] += (pial[:, 0].max() - 4.0) - infl[:, 0].max()
    else:
        infl[:, 0] += (pial[:, 0].min() + 4.0) - infl[:, 0].min()
    infl[:, 1:] += pial[:, 1:].mean(0) - infl[:, 1:].mean(0)

    sulc = nib.freesurfer.read_morph_data(fs / "surf" / f"{h}.sulc")[:ICO6]
    sulc_q = np.clip(np.round(sulc / 2.0 * 127), -127, 127).astype("i1")

    aparc, _, aparc_names = nib.freesurfer.read_annot(fs / "label" / f"{h}.aparc.annot")
    aparc = aparc[:ICO6]
    aparc[aparc < 0] = 0
    yeo, _, yeo_names = nib.freesurfer.read_annot(fs / "label" / f"{h}.Yeo2011_7Networks_N1000.annot")
    yeo = yeo[:ICO6]
    yeo[yeo < 0] = 0

    ba = np.zeros(ICO6, np.uint8)
    for i, name in enumerate(BA_LABELS):
        idx = nib.freesurfer.read_label(fs / "label" / f"{h}.{name}.label")
        idx = idx[idx < ICO6]
        free = ba[idx] == 0
        ba[idx[free]] = i + 1

    entry = {
        "id": f"cortex_{hemi}",
        "kind": "cortex",
        "structure": "cortex",
        "hemi": hemi,
        "vertexCount": ICO6,
        "attributes": {
            "position": blob.add_delta16(q_pos(pial), 3),
            "inflated": blob.add_delta16(q_pos(infl), 3),
            "index": index_entry(blob, shared, ico_tris),
            "sulc": blob.add(sulc_q, "i8"),
            "aparc": blob.add(aparc.astype(np.uint8), "u8"),
            "yeo": blob.add(yeo.astype(np.uint8), "u8"),
            "ba": blob.add(ba, "u8"),
        },
    }
    names = {
        "aparc": [n.decode() for n in aparc_names],
        "yeo": [n.decode() for n in yeo_names],
        "ba": ["none"] + BA_LABELS,
    }
    return entry, names


def subcortical(fs: Path, blob: Blob):
    img = nib.load(fs / "mri" / "aseg.mgz")
    seg = np.asarray(img.dataobj)
    aff = img.header.get_vox2ras_tkr()
    out = []
    for name, hemi, ids, target, sigma in SUBCORTICAL:
        mask = np.isin(seg, ids)
        coords = np.argwhere(mask)
        lo = np.maximum(coords.min(0) - 4, 0)
        hi = coords.max(0) + 5
        sub = mask[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]].astype(np.float32)
        sub = ndimage.gaussian_filter(sub, sigma)
        verts, faces, _, _ = measure.marching_cubes(sub, 0.5)
        verts = verts + lo
        verts = nib.affines.apply_affine(aff, verts)
        mesh = trimesh.Trimesh(verts, faces, process=True)
        # keep the largest connected component
        comps = mesh.split(only_watertight=False)
        mesh = max(comps, key=lambda c: len(c.faces))
        trimesh.smoothing.filter_taubin(mesh, lamb=0.5, nu=-0.53, iterations=12)
        if len(mesh.faces) > target:
            v, f = fast_simplification.simplify(
                mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32),
                target_reduction=1 - target / len(mesh.faces))
            mesh = trimesh.Trimesh(v, f, process=True)
        if mesh.volume < 0:
            mesh.faces = mesh.faces[:, ::-1]
        assert len(mesh.vertices) < 65535
        print(f"  {name:12s} {hemi}  verts={len(mesh.vertices):6d} tris={len(mesh.faces):6d}"
              f" vol={mesh.volume/1000:.1f}cm3")
        out.append({
            "id": f"{name}_{hemi}",
            "kind": "sub",
            "structure": name,
            "hemi": hemi,
            "vertexCount": int(len(mesh.vertices)),
            "attributes": {
                "position": blob.add_delta16(q_pos(np.asarray(mesh.vertices)), 3),
                "index": blob.add_delta16(np.asarray(mesh.faces).astype(np.int64), 1),
            },
        })
    # Fourth-ventricle centroid: used as the centre of the cerebellar folia pattern.
    v4 = np.argwhere(seg == 15).mean(0)
    v4 = nib.affines.apply_affine(aff, v4)
    return out, [round(float(x), 2) for x in v4]


def main():
    fs = Path(sys.argv[1])
    outdir = Path(sys.argv[2])
    outdir.mkdir(parents=True, exist_ok=True)
    blob = Blob()
    meshes = []
    names = None
    shared = {}
    for hemi in ("L", "R"):
        e, names = cortex(fs, hemi, blob, shared)
        meshes.append(e)
    print("subcortical:")
    sub, v4 = subcortical(fs, blob)
    meshes += sub
    data = blob.bytes()
    manifest = {
        "version": 2,
        "space": "fsaverage surface RAS (mm, ~MNI305)",
        "source": "FreeSurfer fsaverage (pial/inflated ico6, aparc, Yeo2011 7-network, BA labels, aseg)",
        "posScale": POS_SCALE,
        "byteLength": len(data),
        "fourthVentricle": v4,
        "labelNames": names,
        "meshes": meshes,
    }
    (outdir / "brain.json").write_text(json.dumps(manifest, indent=1))
    with gzip.open(outdir / "brain.bin.gz", "wb", compresslevel=9) as f:
        f.write(data)
    gz = (outdir / "brain.bin.gz").stat().st_size
    print(f"raw {len(data)/1e6:.2f} MB, gzipped {gz/1e6:.2f} MB")


if __name__ == "__main__":
    main()
