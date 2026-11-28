import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

test('stdio entrypoint serves the same modern MCP tool surface', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'chatgpt-mcp-stdio-'));
  const configPath = join(dir, 'config.json');
  await writeFile(configPath, '{}', 'utf8');

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['--import', 'tsx', 'src/stdio.ts'],
    cwd: process.cwd(),
    env: {
      CHATGPT_MCP_CONFIG: configPath,
      CHATGPT_MCP_LOG_LEVEL: 'silent',
    },
    stderr: 'pipe',
  });
  const client = new Client(
    { name: 'chatgpt-mcp-stdio-test', version: '1.0.0' },
    { versionNegotiation: { mode: { pin: '2026-07-28' } } },
  );

  try {
    await client.connect(transport);
    assert.equal(client.getProtocolEra(), 'modern');
    const listed = await client.listTools();
    assert.deepEqual(listed.tools.map(tool => tool.name), ['system.info']);
  } finally {
    await client.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('Gemini Tasks can read the command result from legacy MCP text content', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gemini-mcp-stdio-'));
  const configPath = join(dir, 'config.json');
  await writeFile(configPath, JSON.stringify({ shell: { enabled: true, allowedCommands: [process.execPath] } }));
  const client = new Client({ name: 'gemini-text-test', version: '1' }, { versionNegotiation: { mode: 'legacy' } });
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: ['--import', 'tsx', 'src/stdio.ts'],
      env: { CHATGPT_MCP_CONFIG: configPath, CHATGPT_MCP_TEXT_RESULTS: 'json', CHATGPT_MCP_LOG_LEVEL: 'silent' },
    }));
    const result = await client.callTool({ name: 'shell.exec', arguments: {
      command: process.execPath, args: ['-e', 'console.log("output"); console.error("diagnostic"); process.exitCode = 7'],
    } });
    assert.ok(!result.isError);
    const expected = result.structuredContent as Record<string, unknown> | undefined;
    assert.ok(expected);
    assert.equal(expected.stdout, 'output\n');
    assert.equal(expected.stderr, 'diagnostic\n');
    assert.equal(expected.exitCode, 7);
    assert.deepEqual(result.content, [{ type: 'text', text: JSON.stringify(expected) }]);
  } finally {
    await client.close();
    await rm(dir, { recursive: true, force: true });
  }
});
