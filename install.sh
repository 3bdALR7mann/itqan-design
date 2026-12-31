#!/bin/sh
# Installs the itqan-design skill for the agents on this machine.
#   ./install.sh                  every supported agent that is found here
#   ./install.sh claude hermes    only these: claude, codex, antigravity, hermes
#   ./install.sh ~/some/skills    any other agent, by its skills folder
set -eu

name=itqan-design
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/skills/$name
main=$HOME/.agents/skills/$name
claude=${CLAUDE_CONFIG_DIR:-$HOME/.claude}
hermes=${HERMES_HOME:-$HOME/.hermes}

fail() { echo "error: $1; nothing was changed" >&2; exit 1; }

[ -f "$src/SKILL.md" ] || fail "$src/SKILL.md not found"

if [ $# -eq 0 ]; then
    [ ! -d "$claude" ] || set -- "$@" claude
    [ ! -d "$hermes" ] || set -- "$@" hermes
fi

# Codex and Antigravity read ~/.agents/skills, where the one real copy lives. The others get a link to it,
# so one update reaches every agent.
links=
for agent in "$@"; do
    case $agent in
        codex | antigravity) continue ;;
        claude) dir=$claude/skills ;;
        hermes)
            dir=$hermes/skills
            # Hermes sorts skills into category folders. Keep an earlier install where it is.
            for old in "$dir"/*/"$name"; do
                [ ! -L "$old" ] || dir=$(dirname "$old")
            done
            ;;
        *)
            [ -d "$agent" ] || fail "$agent is not a supported agent or a folder"
            dir=$agent
            ;;
    esac
    [ -L "$dir/$name" ] || [ ! -e "$dir/$name" ] || fail "$dir/$name already exists and is not a link"
    links="$links$dir
"
done

if [ -e "$main" ] || [ -L "$main" ]; then
    { [ ! -L "$main" ] && grep -q "^name: $name\$" "$main/SKILL.md" 2>/dev/null; } || fail "$main exists and is not a copy of $name"
    rm -rf "$main"
fi
mkdir -p "$(dirname "$main")"
cp -R "$src" "$main"
echo "installed: $main (Codex, Antigravity)"

printf '%s' "$links" | while IFS= read -r dir; do
    mkdir -p "$dir"
    [ ! -L "$dir/$name" ] || rm "$dir/$name"
    ln -s "$main" "$dir/$name"
    echo "linked: $dir/$name"
done

node "$main/scripts/design.mjs" setup
echo "Open a new session to load the skill."
