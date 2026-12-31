#!/bin/sh
# Installs the itqan-design skill in ~/.agents/skills, which Codex, Antigravity and other agents read.
# If your agent keeps its skills somewhere else, add its folder: ./install.sh ~/.hermes/skills
set -eu

name=itqan-design
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/skills/$name
main=$HOME/.agents/skills/$name

[ -f "$src/SKILL.md" ] || { echo "error: $src/SKILL.md not found" >&2; exit 1; }

for dir in "$@"; do
    [ -d "$dir" ] || { echo "error: $dir is not a folder" >&2; exit 1; }
    if [ -e "$dir/$name" ] && [ ! -L "$dir/$name" ]; then
        echo "error: $dir/$name already exists and is not a link; nothing was changed" >&2
        exit 1
    fi
done

if [ -e "$main" ] || [ -L "$main" ]; then
    if [ -L "$main" ] || ! grep -q "^name: $name\$" "$main/SKILL.md" 2>/dev/null; then
        echo "error: $main exists and is not a copy of $name; nothing was changed" >&2
        exit 1
    fi
    rm -rf "$main"
fi
mkdir -p "$(dirname "$main")"
cp -R "$src" "$main"
echo "installed: $main"

# The other folders get a link, so one update reaches every agent.
for dir in "$@"; do
    [ ! -L "$dir/$name" ] || rm "$dir/$name"
    ln -s "$main" "$dir/$name"
    echo "linked: $dir/$name"
done

node "$main/scripts/design.mjs" setup
echo "Open a new session to load the skill."
