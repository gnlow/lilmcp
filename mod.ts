import {
    McpServer,
    WebStandardStreamableHTTPServerTransport as HttpTransport,
    StandardSchemaWithJSON,
} from "npm:@modelcontextprotocol/server@2.4.0"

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
    
    fetch = async (req: Request) => {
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
        
        const transport = new HttpTransport({ sessionIdGenerator: undefined })
        await server.connect(transport)
        return transport.handleRequest(req)
    }
}
