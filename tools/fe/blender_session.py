"""Drive a real, running Blender application - the thing headless bpy is not.

    python3 tools/fe/blender_session.py start      # launch it
    python3 tools/fe/blender_session.py status
    python3 tools/fe/blender_session.py run FILE   # run a script inside it
    python3 tools/fe/blender_session.py stop

WHY THIS EXISTS. Sculpt brushes cannot run under the bpy module.
bpy.ops.sculpt.brush_stroke polls false with "context is incorrect" because
it needs a 3D viewport region, and bpy has no window manager to provide one.
That is a property of the module, not of Blender: the full application has a
window manager, and it will run against a virtual framebuffer with software
OpenGL, with no graphics hardware and no display.

So: Xvfb provides the display, Mesa's llvmpipe provides OpenGL, and the real
Blender binary provides the window manager and the viewport. From there,
sculpting works - verified end to end, see docs/fe/CAPABILITY.md.

Two ways in, both live in the same session:
  * run FILE  - executes a script in the running instance over the socket
  * call()    - the same thing from Python, for incremental work

THE BINARY IS NOT IN THIS REPOSITORY. It is ~1 GB. Fetch it with
`python3 tools/fe/blender_session.py fetch`, which downloads the build whose
version matches the bpy module the other scripts use.
"""
import json, os, socket, subprocess, sys, time

VERSION = "5.3.1"
APPDIR = "/home/user/blender-app"
BIN = os.path.join(APPDIR, "blender-%s-linux-x64" % VERSION, "blender")
URL = ("https://download.blender.org/release/Blender5.3/"
       "blender-%s-linux-x64.tar.xz" % VERSION)
PORT = 9876
HERE = os.path.dirname(os.path.abspath(__file__))

# Software rendering. Without these Blender looks for a GPU, finds no libEGL
# and aborts the process with no Python traceback at all.
ENV = dict(os.environ, LIBGL_ALWAYS_SOFTWARE="1", GALLIUM_DRIVER="llvmpipe")


def call(kind, timeout=600, **params):
    """One command to the running instance. Returns the decoded reply."""
    s = socket.create_connection(("127.0.0.1", PORT), timeout=timeout)
    s.sendall(json.dumps({"type": kind, "params": params}).encode())
    buf = b""
    while True:
        chunk = s.recv(1 << 16)
        if not chunk:
            break
        buf += chunk
        try:
            json.loads(buf.decode())
            break
        except Exception:
            continue
    s.close()
    return json.loads(buf.decode())


def run_script(path):
    """Execute a script file inside the running instance.

    The script runs in Blender's own interpreter with a live viewport, so it
    can enter Sculpt Mode and stroke. Anything it assigns to `result` comes
    back here.
    """
    with open(path) as f:
        return call("execute_code", code=f.read())


def running():
    try:
        call("get_scene_info", timeout=8)
        return True
    except Exception:
        return False


def start(wait=150):
    if running():
        return "already running"
    if not os.path.exists(BIN):
        return "binary missing - run: python3 %s fetch" % __file__
    boot = os.path.join(HERE, "_boot_mcp.py")
    with open(boot, "w") as f:
        f.write(
            "import bpy, addon_utils\n"
            "addon_utils.enable('blender_mcp', default_set=True, persistent=True)\n"
            "bpy.ops.blendermcp.start_server()\n"
            "print('MCP SESSION UP', flush=True)\n")
    log = os.path.join(HERE, "build", "blender_session.log")
    os.makedirs(os.path.dirname(log), exist_ok=True)
    # NOT --factory-startup: that disables add-ons, and the socket server is
    # an add-on.
    subprocess.Popen(
        ["xvfb-run", "-a", "-s", "-screen 0 1280x800x24", BIN,
         "--python", boot],
        env=ENV, stdout=open(log, "w"), stderr=subprocess.STDOUT,
        start_new_session=True)
    for _ in range(wait):
        time.sleep(1)
        if running():
            return "started"
    return "did not come up; see " + log


def stop():
    subprocess.run(["pkill", "-f", "blender-%s" % VERSION], check=False)
    return "stopped"


def fetch():
    os.makedirs(APPDIR, exist_ok=True)
    tar = os.path.join(APPDIR, "blender.tar.xz")
    subprocess.run(["curl", "-sSL", "-o", tar, URL], check=True)
    subprocess.run(["tar", "-xJf", tar, "-C", APPDIR], check=True)
    os.remove(tar)
    subprocess.run(["uvx", "mcp-for-blender", "install-addon"], check=False)
    return BIN


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "start":
        print(start())
    elif cmd == "stop":
        print(stop())
    elif cmd == "fetch":
        print(fetch())
    elif cmd == "run":
        print(json.dumps(run_script(sys.argv[2]), indent=1)[:4000])
    else:
        print("running" if running() else "not running")
