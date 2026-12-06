import {
    McpServer,
    WebStandardStreamableHTTPServerTransport as HttpTransport,
    StandardSchemaWithJSON,
} from "npm:@modelcontextprotocol/server@2.4.0"

import { v7 } from "https://esm.sh/jsr/@std/uuid@1.1.2"

type Session = {
    server: McpServer
    transport: HttpTransport
}

export const tool =
<S extends StandardSchemaWithJSON>(desc: string, schema: S) =>
<R>(
    value: (this: Server, arg: StandardSchemaWithJSON.InferInput<S>) => Promise<R>,
    ctx: ClassMethodDecoratorContext<Server, (this: Server, arg: StandardSchemaWithJSON.InferInput<S>) => Promise<R>>,
) => {
    ctx.addInitializer(function (this: Server) {
        this.tools.push({
            name: ctx.name as string,
            desc,
            schema,
            func: value.bind(this),
        })
    })
}

export abstract class Server {
    name = this.constructor.name
    abstract version: string
    
    tools = [] as {
        name: string,
        desc: string,
        schema: StandardSchemaWithJSON,
        func: <S extends StandardSchemaWithJSON>(arg: StandardSchemaWithJSON.InferInput<S>) => Promise<any>,
    } []
    
    sessions = new Map<string, Session>
    
    makeMcpServer() {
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
                arg =>
                    tool.func(arg).then(res => {
                        if (typeof res == "string")
                            return { content: [{ type: "text", text: res }] }
                        if (typeof res == "object")
                            return {
                                content: [{ type: "text", text: JSON.stringify(res) }],
                                structuredContent: res,
                            }
                        throw new Error("unknown return type")
                    })
                ,
            )
        })
        
        return server
    }
    
    fetch = async (req: Request) => {
        
        const sessionId = req.headers.get("mcp-session-id")
        
        let session: Session
        if (sessionId) {
            if (this.sessions.has(sessionId)) {
                session = this.sessions.get(sessionId)!
            } else {
                console.log(`lilmcp - '${this.name}': Session '${sessionId}' not found`)
                return new Response("Not Found", {
                    status: 404,
                })
            }
        } else {
            const server = this.makeMcpServer()
            let transport: HttpTransport
            transport = new HttpTransport({
                sessionIdGenerator: () => v7.generate(),
                onsessioninitialized: id => {
                    this.sessions.set(id, session)
                    console.log(`lilmcp - '${this.name}': Session '${id}' initialized`)
                },
            })
            session = { server, transport }
            
            await server.connect(transport!)
        }
    
        return session.transport.handleRequest(req)
    }
}
