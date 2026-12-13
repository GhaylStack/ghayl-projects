"""Write a pg_restore selection for a Projects target with preinstalled extensions."""
import argparse
import re
import subprocess
from pathlib import Path


def selection(listing):
    expected = {b"pg_trgm", b"pgcrypto", b"uuid-ossp"}
    installed = set()
    selected = []
    for line in listing.splitlines(keepends=True):
        if re.match(rb"^\d+;\s+\d+\s+\d+\s+EXTENSION - ", line):
            installed.add(line.split()[5])
        if re.match(rb"^\d+;\s+\d+\s+\d+\s+COMMENT - EXTENSION ", line):
            if line.split()[6] not in (expected | {b'"uuid-ossp"'}):
                raise ValueError("Unexpected extension comment. Inspect the archive.")
            continue
        selected.append(line)
    if installed != expected:
        raise ValueError("Check installed extensions and archive contents before restore.")
    return b"".join(selected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dump", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    toc = subprocess.check_output(["pg_restore", "--list", str(args.dump.resolve(strict=True))])
    result = selection(toc)
    with args.output.open("xb") as stream:
        stream.write(result)
