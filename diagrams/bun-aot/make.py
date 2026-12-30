"""Bun の AOT の記事2本のグラフ。数値は記事の表と同じ。
使い方: python3 diagrams/bun-aot/make.py [chartjs2img のパス]"""
import json, subprocess, sys, pathlib
CJ = sys.argv[1] if len(sys.argv) > 1 else 'chartjs2img'
ROOT = pathlib.Path(__file__).resolve().parents[2]
P1, P2 = 'posts/2026/bun-aot-single-binary', 'posts/2027/bun-aot-own-tools'
RED, GRAY, INK, SUB, GRID = '#c5392c', '#94a0b2', '#15233f', '#5b6678', '#e6eaf0'
FONT = 'Hiragino Sans, Noto Sans JP, sans-serif'
def f(size, w='normal'): return {'size': size, 'family': FONT, 'weight': w}
def title(t): return {'display': True, 'text': t, 'align': 'start', 'color': INK, 'font': f(19, 'bold'), 'padding': {'bottom': 18}}
def render(out, chart, h):
    o = ROOT / 'public' / (out + '.png'); o.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([CJ, 'render', '-o', str(o), '-w', '860', '-h', str(h), '--device-pixel-ratio', '2'],
                       input=json.dumps(chart), text=True, capture_output=True)
    print(out, r.returncode, r.stderr.strip()[-200:])
    assert r.returncode == 0 and 'chart ERROR' not in r.stderr
def bars(out, t, labels, series, unit, digits=1, xmax=None):
    """series: [(名前, 値, 色 または 色の配列)]"""
    ds = [{'label': n, 'backgroundColor': c, 'borderRadius': 4, 'barPercentage': .86, 'categoryPercentage': .74 if len(series) > 1 else .8,
           'data': [{'x': v, 'y': l, 'label': f'{v:.{digits}f} {unit}'} for l, v in zip(labels, vs)]} for n, vs, c in series]
    render(out, {'type': 'bar', 'data': {'labels': labels, 'datasets': ds}, 'options': {
        'indexAxis': 'y', 'layout': {'padding': {'top': 16, 'left': 20, 'right': 30, 'bottom': 16}},
        'scales': {'x': {'display': False, 'beginAtZero': True, 'max': xmax or max(max(s[1]) for s in series) * 1.16},
                   'y': {'grid': {'display': False}, 'border': {'display': False}, 'ticks': {'color': INK, 'font': f(16)}}},
        'plugins': {'title': title(t),
                    'legend': {'display': len(series) > 1, 'align': 'start', 'labels': {'color': INK, 'font': f(15), 'boxWidth': 14, 'boxHeight': 14}},
                    'datalabels': {'display': True, 'anchor': 'end', 'align': 'end', 'color': INK, 'font': f(16, 'bold')}}}},
        90 + (34 if len(series) > 1 else 0) + len(labels) * (46 if len(series) == 1 else 72))
def hl(labels, keys): return [RED if l in keys else GRAY for l in labels]

L = ['1.3.14 従来方式', '1.5.0 従来方式', '1.5.0 従来方式 + --trim', '1.5.0 --bytecode', '1.5.0 AOT', '1.5.0 AOT + --trim']
bars(f'{P1}/http-size', 'HTTPのプログラムのファイルサイズ', L, [('サイズ', [63.4, 139.5, 71.5, 139.5, 53.8, 28.3], hl(L, L[4:]))], 'MB')
L = ['1.3.14 従来方式', '1.5.0 従来方式', '1.5.0 --bytecode', '1.5.0 AOT']
bars(f'{P1}/tsc-time', 'tsc --version の時間', L, [('時間', [63.0, 48.5, 13.8, 11.5], hl(L, L[3:]))], 'ms')
L = ['Bun 1.5 AOT', 'Bun 1.5 --bytecode', 'Node.js SEA + useCodeCache', 'pkg', 'Node.js SEA', 'Deno（V8）', 'Deno（QuickJS）']
bars(f'{P1}/tsc-compare', 'tsc --version の時間の比較', L, [('時間', [11.5, 13.8, 38.9, 46.8, 70.6, 79.8, 353.5], hl(L, L[:1]))], 'ms')

pts = [('Bun 1.5 AOT + --trim', 28.3, 10.1, 'top'), ('Bun 1.5 AOT', 53.8, 9.6, 'right'), ('Deno（V8）', 70.8, 18.6, 'right'),
       ('Deno（QuickJS）', 37.4, 66.8, 'right'), ('Node.js SEA', 145.7, 48.9, 'top'), ('pkg', 67.7, 50.9, 'right'), ('Go', 6.3, 5.6, 'top')]
ax = lambda t, m, s: {'min': 0, 'max': m, 'title': {'display': True, 'text': t, 'color': SUB, 'font': f(15)}, 'grid': {'color': GRID},
                      'border': {'display': False}, 'ticks': {'stepSize': s, 'color': SUB, 'font': f(14)}}
render(f'{P1}/http-compare', {'type': 'scatter', 'data': {'datasets': [
    {'data': [{'x': x, 'y': y, 'label': n}], 'pointRadius': 8, 'backgroundColor': RED if n.startswith('Bun') else GRAY, 'borderColor': '#fff', 'borderWidth': 2,
     'datalabels': {'align': a, 'offset': 8}} for n, x, y, a in pts]}, 'options': {
    'layout': {'padding': {'top': 16, 'left': 16, 'right': 30, 'bottom': 12}},
    'scales': {'x': ax('ファイルサイズ（MB）', 160, 20), 'y': ax('時間（ms）', 80, 20)},
    'plugins': {'title': title('HTTPのプログラムのサイズと時間（左下ほど小さく速い）'), 'legend': {'display': False},
                'datalabels': {'display': True, 'color': INK, 'font': f(15, 'bold')}}}}, 500)

def pair(out, t, L, a, b, unit): bars(out, t, L, [('1.3.0 従来方式', a, GRAY), ('1.5.0 AOT', b, RED)], unit)
pair(f'{P2}/time', '1回の描画にかかる時間', ['gridgram（SVG）', 'gridgram（PNG）', 'chartjs2img（PNG）'], [89.8, 178.2, 502.7], [13.0, 92.5, 115.5], 'ms')
pair(f'{P2}/size', 'バイナリのファイルサイズ', ['gridgram（macOS）', 'gridgram（Linux）', 'chartjs2img（macOS）', 'chartjs2img（Linux）'],
     [63.9, 108.5, 85.8, 140.3], [72.1, 89.5, 99.1, 123.4], 'MB')
