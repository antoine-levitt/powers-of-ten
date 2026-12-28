"""Extract the drawing data. Run python3 tools/extract_lhcii.py path/to/1RWT.pdb
with https://files.rcsb.org/download/1RWT.pdb to regenerate lhcii-data.js.
The static viewer needs only the small JS file. Coordinates in ångströms.
"""
import json
from pathlib import Path
import sys


def extract(path):
    residues = []
    pigments = {n: [] for n in (607, 611, 612, 610)}
    bonds = []
    for line in path.read_text().splitlines():
        if line.startswith("CONECT"):
            ids = [int(line[i:i+5]) for i in range(6, 31, 5) if line[i:i+5].strip()]
            bonds.extend((ids[0], j) for j in ids[1:] if j > ids[0])
        if not line.startswith(("ATOM  ", "HETATM")) or line[21] != "A":
            continue
        coords = [float(line[i:i+8]) for i in (30, 38, 46)]
        if line[:4] == "ATOM" and line[12:16].strip() == "CA":
            residues.append(coords)
        site = int(line[22:26])
        if site in pigments and line[17:20] in ("CLA", "CHL"):
            pigments[site].append((int(line[6:11]),line[17:20],line[76:78].strip().title(),coords))

    assert len(residues) == 218
    rows = []
    for site, atoms in pigments.items():
        assert atoms[0][2] == "Mg" and len(atoms) in (65, 66)
        index = {atom[0]: i for i, atom in enumerate(atoms)}
        edges = [[index[i], index[j]] for i,j in bonds if i in index and j in index]
        assert sum(0 in edge for edge in edges) == 4
        rows.append(dict(site=site, kind="a" if atoms[0][1] == "CLA" else "b",
                         atoms=[[el,*xyz] for _,_,el,xyz in atoms], bonds=edges))
    return dict(residues=residues, pigments=rows)


if __name__ == "__main__":
    data = extract(Path(sys.argv[1]))
    (Path(__file__).resolve().parents[1] / "assets/molecules/lhcii-data.js").write_text(
        "// PDB 1RWT, chain A. Liu et al. (2004). See extract_lhcii.py.\n"
        "const lhciiData=" + json.dumps(data,separators=(",",":")) + ";\n")
