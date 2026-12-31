"""One real symbol lookup, using Serena's own Python environment."""
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    async with stdio_client(StdioServerParameters(command="./tools/serena")) as io:
        async with ClientSession(*io) as session:
            await session.initialize()
            reply = await session.call_tool("find_symbol", {
                "name_path_pattern":"idleReward","relative_path":"engine.js","include_body":False})
            text = reply.content[0].text
            print(text[:400])
            if reply.is_error or "idleReward" not in text:
                raise RuntimeError("Lookup failed")
asyncio.run(main())
