"""Run after Maven package and dependency:copy-dependencies. No cloud access needed."""
from pathlib import Path
import zipfile
base = Path(__file__).resolve().parents[1]
target = base / "target"
classes = target / "classes"
libs = sorted((target / "lib").glob("*.jar"))
assert libs and (classes / "com/mauriciojf/deliveryHub/Api.class").exists()
function = target / "function.zip"
with zipfile.ZipFile(function,"w",zipfile.ZIP_DEFLATED) as z:
    for path in sorted(classes.rglob("*")):
        if path.is_file() and (path.suffix==".class" or "static" in path.parts):
            z.write(path,path.relative_to(classes).as_posix())
    for path in libs:
        z.write(path,"lib/"+path.name)
    assert sum(entry.file_size for entry in z.infolist()) < 250*1024*1024
assert function.stat().st_size < 50*1024*1024
with zipfile.ZipFile(target / "DeliveryHub-AWS.zip","w") as z:
    z.write(function,function.name)
    for name in ("deploy.sh","cleanup.sh","README.md"):
        z.writestr(name,(base / "deploy" / name).read_text(encoding="utf-8-sig").replace("\r\n","\n"))
print("Deployment archive: target/DeliveryHub-AWS.zip")
