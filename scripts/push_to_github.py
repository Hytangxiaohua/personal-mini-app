#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
通过 GitHub API 把本地仓库文件原子提交推送到远程仓库。
用途：本机 Git 协议被代理拦截（502）时，改用 API 通道写入。
安全：Token 从环境变量 GITHUB_TOKEN 读取，不写入任何文件。

用法：
  GITHUB_TOKEN=ghp_xxx python scripts/push_to_github.py
"""
import os
import sys
import json
import base64
import subprocess
import urllib.request
import urllib.error

TOKEN = os.environ.get('GITHUB_TOKEN', '').strip()
if not TOKEN:
    print('错误：请设置环境变量 GITHUB_TOKEN')
    sys.exit(1)

OWNER = 'Hytangxiaohua'
REPO = 'personal-mini-app'
BRANCH = 'main'
API = 'https://api.github.com'

HEADERS = {
    'Authorization': 'Bearer ' + TOKEN,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'workbuddy-git-sync'
}


def api(method, path, payload=None, timeout=120):
    """调用 GitHub API，返回解析后的 JSON。"""
    data = None
    if payload is not None:
        data = json.dumps(payload).encode('utf-8')
    headers = dict(HEADERS)
    if data is not None:
        headers['Content-Type'] = 'application/json'
    req = urllib.request.Request(API + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'ignore')
        print('API 错误 %s %s -> HTTP %d' % (method, path, e.code), file=sys.stderr)
        print(body[:1000], file=sys.stderr)
        sys.exit(1)


def main():
    # 1. 验证 Token 有效性
    user = api('GET', '/user')
    print('Token 验证成功：%s' % user.get('login'))

    # 2. 读取远程 main 分支最新 commit（作为父提交，保留历史）
    ref = api('GET', '/repos/%s/%s/git/ref/heads/%s' % (OWNER, REPO, BRANCH))
    parent_sha = ref['object']['sha']
    print('远程最新 commit：%s' % parent_sha[:10])

    # 3. 列出本地 Git 追踪的全部文件
    # 用 -z 以 NUL 分隔，并关闭 quotepath，避免中文文件名被转义成 \344 形式
    out = subprocess.check_output(
        ['git', '-c', 'core.quotepath=false', 'ls-files', '-z']
    ).decode('utf-8')
    files = [f for f in out.split('\x00') if f.strip()]
    print('本地待推送文件数：%d' % len(files))

    # 4. 逐个文件创建 blob（内容为 base64）
    tree_items = []
    for i, f in enumerate(files, 1):
        with open(f, 'rb') as fh:
            raw = fh.read()
        blob = api('POST', '/repos/%s/%s/git/blobs' % (OWNER, REPO), {
            'content': base64.b64encode(raw).decode('ascii'),
            'encoding': 'base64'
        })
        tree_items.append({
            'path': f,
            'mode': '100644',
            'type': 'blob',
            'sha': blob['sha']
        })
        if i % 20 == 0 or i == len(files):
            print('  已上传 blob：%d/%d' % (i, len(files)))

    # 5. 创建完整 tree（不基于 base_tree，等于整体替换远程文件）
    tree = api('POST', '/repos/%s/%s/git/trees' % (OWNER, REPO), {
        'tree': tree_items
    })
    print('Tree 已创建：%s' % tree['sha'][:10])

    # 6. 创建 commit，父提交指向远程最新，保留历史
    commit = api('POST', '/repos/%s/%s/git/commits' % (OWNER, REPO), {
        'message': 'feat: 同步本地 V1.0 完整版（一骅日课手账，146 项测试通过）',
        'tree': tree['sha'],
        'parents': [parent_sha]
    })
    print('Commit 已创建：%s' % commit['sha'][:10])

    # 7. 强制更新 main 分支引用（覆盖远程草稿版）
    api('PATCH', '/repos/%s/%s/git/refs/heads/%s' % (OWNER, REPO, BRANCH), {
        'sha': commit['sha'],
        'force': True
    })
    print('推送成功！仓库：https://github.com/%s/%s' % (OWNER, REPO))


if __name__ == '__main__':
    main()
