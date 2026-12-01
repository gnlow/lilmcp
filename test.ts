import { Server, tool } from "./mod.ts"
import * as z from "https://esm.sh/zod@4.6.7"

class Test extends Server {
    name = "test"
    version = "0.1.0"
    
    @tool("greet", z.object({ name: z.string() }))
    async greet({ name }: { name: string }) {
        return `Hello, ${name}`
    }
}

const app = new Test()

export default { fetch(req: Request) { return app.fetch(req) } }