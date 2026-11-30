#!/usr/bin/env python3
"""Assemble a portable, dependency-free card-pack site from reviewed local art."""
from __future__ import annotations
import argparse
import hashlib
import json
import shutil
from pathlib import Path


def assemble(config_path: Path, assets_path: Path, output: Path) -> dict:
    config_path = config_path.resolve()
    assets_path = assets_path.resolve()
    output = output.resolve()
    template = Path(__file__).resolve().parents[1] / 'assets' / 'site-template'
    config = json.loads(config_path.read_text(encoding='utf-8'))
    if not isinstance(config, dict):
        raise ValueError('Config must be a JSON object')
    for field in ('title', 'brand', 'headline', 'description', 'pack', 'back', 'rareBack', 'foil'):
        if not isinstance(config.get(field), str) or not config[field].strip():
            raise ValueError(f'config.{field} must be a non-empty string')
    cards = config.get('cards')
    if not isinstance(cards, list) or len(cards) != 5 or not all(isinstance(c, dict) for c in cards) or sum(c.get('rare') is True for c in cards) != 1:
        raise ValueError('The supplied storyboard requires four regular cards and one rare card. Adapt the timeline/layout before changing the count.')
    identifiers = set()
    for card in cards:
        for field in ('id', 'title', 'image'):
            if not isinstance(card.get(field), str) or not card[field].strip():
                raise ValueError(f'Each card needs a non-empty {field}')
        if card['id'] in identifiers:
            raise ValueError('Card IDs must be unique')
        identifiers.add(card['id'])
        if 'rare' in card and not isinstance(card['rare'], bool):
            raise ValueError('card.rare must be true or false')
    if output.exists() and (not output.is_dir() or any(output.iterdir())):
        raise ValueError(f'Refusing to overwrite non-empty output: {output}')
    if output == assets_path or output in assets_path.parents or assets_path in output.parents:
        raise ValueError('Use separate input assets and output site directories')
    files: dict[str, Path] = {}

    def asset_url(value: str) -> str:
        relative = Path(value)
        if relative.is_absolute() or '..' in relative.parts or '\\' in value or '://' in value:
            raise ValueError(f'Asset must be a relative local path: {value}')
        if relative.parts and relative.parts[0] == 'assets':
            relative = Path(*relative.parts[1:])
        source = (assets_path / relative).resolve()
        if assets_path not in source.parents or not source.is_file():
            raise ValueError(f'Asset missing or outside input directory: {value}')
        if source.suffix.lower() not in ('.webp', '.png', '.jpg', '.jpeg', '.avif'):
            raise ValueError(f'Use a reviewed raster asset: {source.name}')
        url = 'assets/' + relative.as_posix()
        files[url] = source
        return url

    for field in ('pack', 'back', 'rareBack', 'foil'):
        config[field] = asset_url(config[field])
    for card in cards:
        card['image'] = asset_url(card['image'])
    config['cards'] = [c for c in cards if not c.get('rare')] + [c for c in cards if c.get('rare')]
    config['assetBytes'] = {url: path.stat().st_size for url, path in files.items()}
    manifest = {'assets': [{'url': url, 'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()} for url, path in files.items()],
                'totalBytes': sum(config['assetBytes'].values()), 'count': len(files)}
    config['assetVersions'] = {item['url']: item['sha256'][:16] for item in manifest['assets']}
    # Validate everything before creating any output; preserve reviewed source art.
    output.mkdir(parents=True, exist_ok=True)
    for name in ('index.html', 'style.css', 'app.js', 'effects.js'):
        shutil.copy2(template / name, output / name)
    for url, source in files.items():
        target = output / url
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    (output / 'config.json').write_text(json.dumps(config, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (output / 'asset-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', required=True, type=Path, help='Theme and card metadata JSON')
    parser.add_argument('--assets', required=True, type=Path, help='Directory containing reviewed image assets')
    parser.add_argument('--output', required=True, type=Path, help='New or empty output site directory')
    args = parser.parse_args()
    try:
        report = assemble(args.config, args.assets, args.output)
    except (ValueError, OSError, json.JSONDecodeError) as error:
        parser.exit(1, f'Cannot create site: {error}\n')
    print(json.dumps({'output': str(args.output.resolve()), **report}, ensure_ascii=False, indent=2))
    print('Serve the output over HTTP: python3 -m http.server 5188 --directory <output>')


if __name__ == '__main__':
    main()
