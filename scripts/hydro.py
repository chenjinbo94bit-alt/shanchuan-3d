"""首次运行从 HydroSHEDS 获取两个原始分区，输入文件与衍生河网均不随源码分发。"""
import hashlib
import subprocess
from pathlib import Path
import time
import sys

CACHE = Path(__file__).resolve().parents[1] / '.cache' / 'hydro'
ARCHIVES = {
    'as': (90510995, '29780b0a75f90024f22e7e2029e5e3045f7325cda0528db65c5cc4c864b98525'),
    'si': (47301335, 'ea7432be3b350f3e83f22750de33fd765ae61b2e1847c525175939b06ff1cb15'),
}


def verified(path, region):
    size, expected = ARCHIVES[region]
    if not path.is_file() or path.stat().st_size != size:
        return False
    digest = hashlib.sha256()
    with path.open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest() == expected


def download(region):
    target = CACHE / f'{region}.zip'
    if verified(target, region):
        print(f'HydroRIVERS {region} 已核验，复用本地原包', flush=True)
        return
    url = f'https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_{region}_shp.zip'
    size = ARCHIVES[region][0]
    temp = target.with_suffix('.zip.part')
    CACHE.mkdir(parents=True, exist_ok=True)
    # curl 可以沿用系统的证书、代理和 HTTP/2。让 curl 检查服务端是否真的从断点开始返回。
    # 下载只写临时文件，校验成功后再原子替换，避免中途退出后把不完整的 ZIP 交给下游。
    if temp.exists() and temp.stat().st_size >= size:
        if verified(temp, region):
            temp.replace(target)
            return
        temp.unlink()
    for attempt in range(4):
        offset = temp.stat().st_size if temp.exists() else 0
        print(f'{url}  从 {offset:,} / {size:,} 字节开始', flush=True)
        try:
            result = subprocess.run([
                'curl', '--disable', '--fail', '--show-error', '--location', '--proto', '=https',
                '--progress-bar' if sys.stderr.isatty() else '--silent',
                '--connect-timeout', '45', '--speed-limit', '256', '--speed-time', '120',
                '--continue-at', '-', '--max-filesize', str(size), '--output', str(temp), url,
            ])
        except FileNotFoundError:
            raise SystemExit('找不到 curl。请安装 curl 或按 README 手动放置原包。')
        if result.returncode == 0:
            if not verified(temp, region):
                raise SystemExit(f'{url} 校验失败，未替换原包。请核对 docs/river-data.md 后重新运行。')
            temp.replace(target)
            print(f'HydroRIVERS {region} 校验成功', flush=True)
            return
        if result.returncode not in (6, 7, 16, 18, 28, 35, 52, 55, 56, 92) or attempt == 3:
            raise SystemExit(f'{url} 下载中断。可重跑 npm run setup 续传，或按 README 手动放置原包。')
        time.sleep(2 ** attempt)


if __name__ == '__main__':
    for key in ARCHIVES:
        download(key)
