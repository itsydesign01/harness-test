#!/bin/bash
# image-size — 1MB를 넘는 이미지(png·jpg·jpeg·webp·gif)를 저장하면 Claude에게 돌려준다(exit 2).
# Next.js 이미지 최적화가 큰 원본에서 400 에러를 낸다. Figma에서 받은 이미지는 줄여서 넣는다.
FILE="$HOOK_FILE_PATH"

shopt -s nocasematch
case "$FILE" in
    *.png|*.jpg|*.jpeg|*.webp|*.gif) ;;
    *) exit 0 ;;
esac
[[ -f "$FILE" ]] || exit 0

SIZE=$(wc -c < "$FILE" 2>/dev/null | tr -d ' ') || exit 0
[[ -n "$SIZE" && "$SIZE" -gt 1048576 ]] || exit 0

MB=$(awk -v s="$SIZE" 'BEGIN { printf "%.1f", s / 1048576 }')
echo "[image-size] $(basename "$FILE") — ${MB}MB로 1MB를 넘습니다. Next.js 이미지가 400 에러를 내므로 1MB 이하로 줄이세요." >&2
exit 2
