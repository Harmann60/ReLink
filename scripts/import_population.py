"""Clip the 2020 India WorldPop people-per-pixel raster to the drill areas."""
import argparse
import json
import math
import struct
from hashlib import sha256
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data/geo"
SOURCE = "https://data.worldpop.org/GIS/Population/Global_2000_2020/2020/IND/ind_ppp_2020.tif"
BOXES = {"kalpa": (78.244, 31.51, 78.281, 31.56), "pune": (73.836, 18.50, 73.89, 18.55)}


def decompress(buf):
    """TIFF LZW with early code-width changes. This release uses one strip per row."""
    out = bytearray()
    bit, width = 0, 9
    table = None
    while bit + width <= len(buf)*8:
        start = bit//8
        bits = int.from_bytes(buf[start:start+3].ljust(3, b'\0'), 'big')
        code = (bits >> (24 - bit%8 - width)) & ((1 << width) - 1)
        bit += width
        if code == 256:
            table = [bytes([i]) for i in range(256)] + [None, None]
            prev, width = None, 9
            continue
        if code == 257:
            return out
        if table is None or code > len(table) or (code == len(table) and not prev):
            raise ValueError("Invalid LZW code")
        entry = table[code] if code < len(table) else prev + prev[:1]
        out.extend(entry)
        if prev and len(table) < 4096:
            table.append(prev + entry[:1])
            if width < 12 and len(table) == (1 << width)-1:
                width += 1
        prev = entry
    raise ValueError("Truncated strip")


def extract(header, read_rows, date):
    # Intentionally specific to this BigTIFF release. Refuse changed layouts.
    if header[:4] != b'II+\0' or struct.unpack_from('<Q', header, 8)[0] != 16:
        raise ValueError('Expected original India BigTIFF')
    dx, dy, _ = struct.unpack_from('<ddd', header, 552624)
    x, y = struct.unpack_from('<dddddd', header, 552648)[3:5]
    if abs(x-68.185416408) > 1e-8 or abs(y-35.501250059) > 1e-8 or any(
            abs(s-1/1200) > 1e-10 for s in [dx, dy]):
        raise ValueError("Unexpected grid")
    offsets = struct.unpack_from('<34497Q', header, 276388)
    sizes = struct.unpack_from('<34497Q', header, 412)
    result = dict(source=SOURCE, retrieved=date, year=2020, dx=dx, dy=dy, grids={})
    for key, (west, south, east, north) in BOXES.items():
        col, end = int((west-x)/dx), int((east-x)/dx)+1
        first, last = int((y-north)/dy), int((y-south)/dy)+1
        rows = []
        digest = sha256()
        for i in range(first, last):
            raw = read_rows(key, offsets[first], offsets[i], sizes[i])
            digest.update(raw)
            row = decompress(raw)
            if len(row) != 35075*4:
                raise ValueError('Unexpected strip size')
            cells = struct.unpack_from(f'<{end-col}f', row, col*4)
            rows.append([round(c, 5) if math.isfinite(c) and c >= 0 else None for c in cells])
        result['grids'][key] = dict(west=x+col*dx, north=y-first*dy,
                                  stripsSha256=digest.hexdigest(), cells=rows)
    (DATA/'population.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--date', required=True)
    args = parser.parse_args()
    with args.source.open('rb') as source:
        def read_rows(key, start, pos, size):
            source.seek(pos)
            return source.read(size)
        extract(source.read(553001), read_rows, args.date)
