import {
    McpServer,
    WebStandardStreamableHTTPServerTransport as HttpTransport,
    StandardSchemaWithJSON,
} from "npm:@modelcontextprotocol/server@2.4.0"

export const tool =
<S extends StandardSchemaWithJSON>(desc: string, schema: S) =>
<Args extends unknown[], R>(
    value: (this: Server, ...args: Args) => R,
    ctx: ClassMethodDecoratorContext<Server, (this: Server, ...args: Args) => R>,
) => {
    ctx.addInitializer(function (this: Server) {
        this.tools.push({
            name: ctx.name as string,
            desc,
            schema,
            func: value.bind(this),
        })
    })
    return function (this: Server, ...args: Args) {
        return value.call(this, ...args)
    }
}

export abstract class Server {
    abstract name: string
    abstract version: string
    
    tools = [] as {
        name: string,
        desc: string,
        schema: StandardSchemaWithJSON,
        func: (...args: any) => any,
    } []
    
    async fetch(req: Request) {
        const server = new McpServer({
            name: this.name,
            version: this.version,
        })
        
        this.tools.forEach(tool => {
            server.registerTool(
                tool.name,
                {
                    description: tool.desc,
                    inputSchema: tool.schema,
                },
                tool.func,
            )
        })
        
        const transport = new HttpTransport({ sessionIdGenerator: undefined })
        await server.connect(transport)
        return transport.handleRequest(req)
    }
}

import * as z from "https://esm.sh/zod@4.6.7"

class Test extends Server {
    name = "test"
    version = "0.1.0"
    
    @tool("greet", z.object({ name: z.string() }))
    greet() {
    
    }
}

const a = new Test()
console.log(a.tools)
