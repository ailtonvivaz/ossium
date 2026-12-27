#!/bin/bash

# Script to detect and remove duplicate entries from OSS.json based on repo field

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# File path
FILE_PATH="$(dirname "$0")/../lib/OSS.json"

echo -e "${BLUE}🔍 Reading OSS.json file...${NC}"

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo -e "${RED}❌ Error: jq is not installed${NC}"
    echo "Install it with: sudo apt install jq"
    exit 1
fi

# Check if file exists
if [ ! -f "$FILE_PATH" ]; then
    echo -e "${RED}❌ Error: File not found: $FILE_PATH${NC}"
    exit 1
fi

# Count total entries
TOTAL_ENTRIES=$(jq '. | length' "$FILE_PATH")
echo -e "${BLUE}📊 Total entries: $TOTAL_ENTRIES${NC}"

# Find duplicates
echo -e "${BLUE}🔍 Checking for duplicates...${NC}"

# Get all repos and find duplicates
DUPLICATES=$(jq -r '[.[] | .repo] | group_by(.) | map(select(length > 1)) | .[] | .[0]' "$FILE_PATH")

if [ -z "$DUPLICATES" ]; then
    echo -e "${GREEN}✅ No duplicates found!${NC}"
    exit 0
fi

# Count duplicates
DUPLICATE_COUNT=$(echo "$DUPLICATES" | wc -l)
echo -e "${YELLOW}⚠️  Found duplicates for $DUPLICATE_COUNT repository(ies):${NC}\n"

# Show duplicates
while IFS= read -r repo; do
    echo -e "${YELLOW}   Repository: $repo${NC}"
    # Show company names for this duplicate repo
    COMPANIES=$(jq -r --arg repo "$repo" '.[] | select(.repo == $repo) | .company' "$FILE_PATH" | paste -sd ", ")
    echo -e "   Company names: $COMPANIES"
    echo ""
done <<< "$DUPLICATES"

# Remove duplicates (keep first occurrence)
echo -e "${BLUE}🧹 Removing duplicates...${NC}"

# Create backup
cp "$FILE_PATH" "$FILE_PATH.bak"
echo -e "${BLUE}💾 Backup created: $FILE_PATH.bak${NC}"

# Remove duplicates using jq (unique_by keeps first occurrence)
jq 'unique_by(.repo)' "$FILE_PATH" > "$FILE_PATH.tmp" && mv "$FILE_PATH.tmp" "$FILE_PATH"

# Count entries after cleanup
FINAL_ENTRIES=$(jq '. | length' "$FILE_PATH")
REMOVED=$((TOTAL_ENTRIES - FINAL_ENTRIES))

echo -e "${GREEN}✅ Cleaned! Removed $REMOVED duplicate(s)${NC}"
echo -e "${GREEN}📊 Final count: $FINAL_ENTRIES unique entries${NC}"
