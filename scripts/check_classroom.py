"""Build and rehearse the classroom downloads in a temporary directory on Linux."""
from contextlib import contextmanager
import os
from pathlib import Path
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from package_classroom import ROOT, digest, package, version_of


@contextmanager
def classroom_server(folder, env):
    # Reserve a private port before spawning Uvicorn. Never send a test vote to
    # a developer's existing server, even when two rehearsals run concurrently.
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = str(listener.getsockname()[1])
        fd = listener.fileno()
        server = subprocess.Popen(
            [sys.executable, '-m', 'uvicorn', 'backend.api:app', '--fd', str(fd),
             '--log-level', 'warning', '--no-access-log'],
            cwd=folder, env=env, pass_fds=(fd,))
    try:
        yield port
    finally:
        server.terminate()
        try:
            server.wait(timeout=8)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


def prepare(dest):
    package(ROOT, dest)
    name = 'ReLink-' + version_of(ROOT)
    archive = dest / (name + '-classroom.zip')
    single = dest / (name + '.html')
    checks = (dest / 'SHA256SUMS.txt').read_text().splitlines()
    if checks != [f'{digest(path)}  {path.name}' for path in (archive, single)]:
        raise ValueError('Classroom download checksum mismatch')
    with ZipFile(archive) as bundle:
        bundle.extractall(dest / 'unpacked')
    folder = dest / 'unpacked' / name
    if (folder / 'ReLink.html').read_bytes() != (ROOT / 'frontend/dist/index.html').read_bytes():
        raise ValueError('The classroom ZIP does not contain the current build')
    return folder, single


def main():
    if not __debug__:
        raise RuntimeError('Enable Python assertions to run the browser checks.')
    browser_python = os.getenv('PLAYWRIGHT_PYTHON', sys.executable)
    with TemporaryDirectory(prefix='relink-classroom-') as tmp:
        dest = Path(tmp)
        folder, single = prepare(dest)
        env = dict(os.environ, RELINK_HTML=str(folder / 'ReLink.html'),
                   RELINK_STANDALONE=str(single), RELINK_POLLS_DB=str(dest / 'votes.db'),
                   SHOTS=str(dest / 'screenshots'), NO_PROXY='localhost,127.0.0.1,relink.localhost')
        for key in ('UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'VERCEL', 'PYTHONPATH'):
            env.pop(key, None)

        def check(script, *args, python=browser_python):
            print('Running', script, *args, flush=True)
            subprocess.run([python, '-u', str(ROOT / 'scripts' / script), *args],
                           env=env, check=True, timeout=240)

        with classroom_server(folder, env) as port:
            env.update(PORT=port, BASE=f'http://127.0.0.1:{port}/')
            check('check_package.py', port, python=sys.executable)
            check('check_presentation.py')
            check('check_workspaces.py')
        # No server is available to mask missing files in the extracted ZIP.
        check('check_workspaces.py', '--offline')
        check('check_terrain.py')
        check('check_validation.py')
        print('Classroom rehearsal passed.')


if __name__ == '__main__':
    main()
