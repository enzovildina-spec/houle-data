#!/usr/bin/env python3
"""Houle - niveaux de marée par port (SHOM, « Références altimétriques maritimes », Licence Ouverte Etalab 2.0).
Entrée : RAM.csv (séparateur tabulation). Sortie : JSON compact [[nom, lat, lon, PHMA, PMVE, PMME, NM, BMME, BMVE, PBMA], ...]
Toutes les hauteurs sont en mètres au-dessus du zéro hydrographique (comme marée.info). Les sites sans niveaux de marée sont ignorés."""
import csv, json, sys

def num(v):
    try:
        return round(float(v), 2)
    except (TypeError, ValueError):
        return None

def main(src, dst):
    out = []
    with open(src, encoding='utf-8-sig', newline='') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            lat, lon = num(r.get('LATITUDE')), num(r.get('LONGITUDE'))
            lat = float(r['LATITUDE']) if lat is not None else None
            lon = float(r['LONGITUDE']) if lon is not None else None
            vals = [num(r.get(k)) for k in ('PHMA', 'PMVE', 'PMME', 'NM', 'BMME', 'BMVE', 'PBMA')]
            if lat is None or lon is None or vals[0] is None or vals[6] is None or vals[3] is None:
                continue
            out.append([r['SITE'].strip(), round(lat, 4), round(lon, 4)] + vals)
    json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'sites')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
