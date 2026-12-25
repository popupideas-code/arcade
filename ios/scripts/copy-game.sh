#!/bin/sh
# Xcode build step: copies the web game into the app, so both versions share one source.
set -eu
to="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/web"
mkdir -p "$to"
rsync -a --delete --exclude thumb.png --exclude README.md "$SRCROOT/../soft-landing/" "$to/"
