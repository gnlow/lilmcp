import { Server, tool } from "./mod.ts"
import * as z from "https://esm.sh/zod@4.6.7"

class Test extends Server {
    version = "0.1.0"
    
    @tool("greet", z.object({ name: z.string() }))
    async greet({ name }: { name: string }) {
        return `Hello, ${name}. Session: '${this.sessionId}'`
    }
    
    @tool("roll d6 dice", z.object({ }))
    async d6() {
        return ""+~~(1+Math.random()*6)
    }
}

const server = new Test

export default server
