"""So số giao hàng 1 ngày: app cũ (van-don-sale ?loai=data_ngay, GET công khai, CHỈ ĐỌC) — in JSON gọn để đối chiếu
với nhóm 3 trong bảng NT8.doi_chieu (One). Không cần mật khẩu.
Chạy:  python tools/so-app-cu.py 2026-12-08     (bỏ ngày = hôm qua)"""
import json, os, re, sys, urllib.request, datetime
sys.stdout.reconfigure(encoding='utf-8')
# Địa chỉ web app KHÔNG để trong git (kho công khai): đọc từ file riêng trên máy gas/zz_rieng.js
VDS = re.search(r"VDS_WEB = '([^']+)'", open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gas', 'zz_rieng.js'), encoding='utf-8').read()).group(1)
ONE = 'https://dovantoanai-ui.github.io/nemthanh-one/'
ngay = sys.argv[1] if len(sys.argv) > 1 else (datetime.datetime.utcnow() + datetime.timedelta(hours=7) - datetime.timedelta(days=1)).strftime('%Y-%m-%d')
d = json.loads(urllib.request.urlopen(VDS + '?loai=data_ngay&ngay=' + ngay, timeout=180).read().decode('utf-8'))
t = d.get('tongHop') or {}
ra = {'ngay': ngay, 'ok': d.get('ok'),
      'tong': [t.get('tong', {}).get(k, 0) for k in ('soDon', 'slGiao', 'slDoi', 'doanhThu')],
      'theo_nv': {x['nv']: [x['soDon'], x['slGiao'], x['slDoi'], round(x['doanhThu'])] for x in t.get('theoNV', []) if any([x['soDon'], x['slGiao'], x['slDoi'], x['doanhThu']])}}
try:
    ra['app_one_mo_duoc'] = urllib.request.urlopen(ONE, timeout=60).status == 200
except Exception as e:
    ra['app_one_mo_duoc'] = 'loi: ' + str(e)
print(json.dumps(ra, ensure_ascii=False))
