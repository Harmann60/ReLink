from pathlib import Path
import json
from .fixtures import valley, city, example, pune, kalpa
from .network import compile_scenario

if __name__ == "__main__":
    out = Path(__file__).resolve().parents[1] / 'frontend' / 'src' / 'networks.json'
    data = [compile_scenario(f()) for f in (valley, city, example, pune, kalpa)]
    out.write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf8')
    print(f"Compiled {sum(sum(t is not None for t in s['times']) for s in data)} network states")
