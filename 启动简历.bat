@echo off
setlocal
chcp 65001 >nul
rem 切到脚本所在目录（也支持 UNC 路径），全程只用相对路径
pushd "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if exist "dist\index.html" goto serve

echo [magic-resume-lite] 未找到构建产物，正在安装依赖并构建...
call corepack pnpm install
if errorlevel 1 goto installfail
call corepack pnpm build
if errorlevel 1 goto buildfail

:serve
echo [magic-resume-lite] 启动本地服务...
node scripts\serve.mjs %*
goto done

:nonode
echo [magic-resume-lite] 未找到 Node.js，请先安装 Node.js 20.19+ 或 22.12+
goto done

:installfail
echo [magic-resume-lite] 依赖安装失败，请检查网络或手动运行 corepack pnpm install
goto done

:buildfail
echo [magic-resume-lite] 构建失败，请手动运行 corepack pnpm build 查看错误
goto done

:done
popd
pause