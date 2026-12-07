# 代码库统计

> 统计基线为 2026-12-07 的 `master` 提交 `c0a76ac`，应用版本为 `1.1.0`。

## 规模

### 按语言的代码行数

文件递归统计。物理行计入空行、注释与测试。前端测试包含在 `.ts` 和 `.tsx` 数字中。Rust 内联测试计入 `src-tauri/src/`，集成测试单列。

| 目录 | 扩展名 | 文件数 | 其中 `*.test.*` | 物理行 |
|------|------|-------:|----------------:|------:|
| `src/` | `.ts` | 84 | 41 | 16,326 |
| `src/` | `.tsx` | 75 | 4 | 19,158 |
| `src/` | `.css` | 4 | 0 | 1,729 |
| `src-tauri/src/` | `.rs` | 106 | 内联 | 76,078 |
| `src-tauri/tests/` | `.rs` | 2 | 集成测试 | 181 |
| **合计** | | **271** | | **113,472** |

```mermaid
xychart-beta
    title "源码与独立测试文件的物理行数"
    x-axis ["TS", "TSX", "CSS", "Rust", "Rust 集成测试"]
    y-axis "物理行" 0 --> 80000
    bar [16326, 19158, 1729, 76078, 181]
```

### 文件构成

前端 163 个文件中有 45 个 `*.test.*` 和 118 个其他 `.ts`、`.tsx`、`.css` 文件。测试文件清单见[测试](how-to-contribute/testing.md#前端测试文件)。

## Git 历史

- `HEAD` 可达提交数为 576。首个提交 `91352c7` 日期为 2026-04-18。
- 本地已有 109 个标签，含正式版与预发布版。`v1.1.0` 指向 2026-10-20 的 `8fc3549`，其后至 `c0a76ac` 只有 README 改动。

里程碑见[项目历史](lore.md)。

## 复算

在对应提交的仓库根目录运行 PowerShell。

```powershell
$roots = 'src', 'src-tauri/src', 'src-tauri/tests'
foreach ($root in $roots) {
    $extensions = if ($root -eq 'src') { '.ts', '.tsx', '.css' } else { '.rs' }
    Get-ChildItem -LiteralPath $root -Recurse -File |
        Where-Object { $_.Extension -in $extensions } |
        Group-Object Extension |
        ForEach-Object {
            $lineCount = $_.Group | ForEach-Object {
                [IO.File]::ReadAllLines($_.FullName).Length
            } | Measure-Object -Sum
            [pscustomobject]@{
                Root = $root
                Extension = $_.Name
                Files = $_.Count
                FrontendTests = if ($root -eq 'src') {
                    @($_.Group | Where-Object Name -Like '*.test.*').Count
                }
                Lines = $lineCount.Sum
            }
        }
}
git rev-list --count HEAD
@(git tag).Count
```
