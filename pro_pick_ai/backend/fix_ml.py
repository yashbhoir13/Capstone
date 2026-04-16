with open('app/ml_service.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = lines[:363]

new_lines.append('            "r2_holdout": bundle.get("r2_holdout"),\n')
new_lines.append('            "artifact_path": str(ARTIFACT_PATH),\n')
new_lines.append('            "artifact_exists": ARTIFACT_PATH.exists(),\n')
new_lines.append('        },\n')
new_lines.append('    }\n\n')

new_lines.extend(lines[564:])

with open('app/ml_service.py', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print('File rewritten successfully.')
