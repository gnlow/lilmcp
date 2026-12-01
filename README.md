# lilmcp
Lil MCP Wrapper

```ts
// yourServer.ts
import { Server, tool } from "https://gnlow.dev/lilmcp"
import * as z from "https://esm.sh/zod@4.6.7"

export default new class Test extends Server {
    name = "test"
    version = "0.1.0"
    
    @tool("greet", z.object({ name: z.string() }))
    async greet({ name }: { name: string }) {
        return `Hello, ${name}`
    }
}
```
```sh
deno serve yourServer.ts
```
