#!/bin/sh
set -eu
umask 0002

rm -rf /tmp/sump-run-project
mkdir -p /tmp/sump-run-project
cp -a /project/. /tmp/sump-run-project/
if /usr/local/bin/godot "$@"; then
	status=0
else
	status=$?
fi
if [ -d /output ]; then
	chmod -R g+rwX /output
fi
exit "$status"
