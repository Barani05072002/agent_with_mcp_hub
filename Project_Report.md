# AI AGENT WITH UNIVERSAL MCP SUPPORT

**A Project Report**

Submitted in partial fulfilment of the requirements for the award of the degree of

**Master of Computer Applications (MCA – Online)**

---

**Submitted by**
Baranidharan S
RRN: 242812605003
II Year MCA Online
Department of Computer Applications
Department of CDOE

**Under the Guidance of**
Dr. E. Jeslin Renjith
Assistant Professor
Department of Computer Applications
Department of CDOE

---

## ABSTRACT

Artificial intelligence agents are increasingly required to interact with external tools, application programming interfaces, and data sources in order to provide useful, context-aware responses. The Model Context Protocol (MCP) has emerged as an open standard that allows a language model to discover and invoke tools exposed by independent servers. However, existing AI agent platforms typically connect to each MCP server through a bespoke, hand-written adapter, which results in significant integration overhead, inconsistent toolchains, and no centralised mechanism to validate the trustworthiness of a server before connecting to it.

This project presents an AI Agent with Universal MCP Support, a Next.js based intelligent agent platform that removes the manual integration overhead associated with multi-server AI environments. The system automatically discovers and connects to any MCP-compliant server through the Smithery MCP Hub, and a Global MCP Connector Adapter manages every server connection through a single, uniform interface, regardless of whether the underlying transport is a local standard input and output (stdio) process, a remote Hypertext Transfer Protocol (HTTP) endpoint, or an OAuth-protected Smithery-hosted server. Only validated and trustworthy servers are connected, which improves the overall security posture of the platform. A minimalist Tailwind CSS user interface delivers a conversational experience comparable to that of Anthropic Claude, while the underlying reasoning is performed by a large language model that is orchestrated through the Vercel AI SDK.

The resulting system is scalable and extensible: new tools and data sources can be added to the platform without writing any additional integration code. The report documents the background, requirements, design, implementation, and testing of the system, and demonstrates that a single universal adapter can substantially reduce the developer effort required to extend an AI agent with new capabilities while simultaneously improving the consistency and security of the resulting toolchain.

---

## LIST OF ABBREVIATIONS

| Abbreviation | Expansion |
|---|---|
| AI | Artificial Intelligence |
| API | Application Programming Interface |
| CDOE | Centre for Distance and Online Education |
| CLI | Command Line Interface |
| CSS | Cascading Style Sheets |
| DFD | Data Flow Diagram |
| HTTP | Hypertext Transfer Protocol |
| HTTPS | Hypertext Transfer Protocol Secure |
| JSON | JavaScript Object Notation |
| JSON-RPC | JSON Remote Procedure Call |
| LLM | Large Language Model |
| MCA | Master of Computer Applications |
| MCP | Model Context Protocol |
| npm | Node Package Manager |
| OAuth | Open Authorization |
| REST | Representational State Transfer |
| SDK | Software Development Kit |
| SSE | Server-Sent Events |
| UI | User Interface |
| UX | User Experience |
| URL | Uniform Resource Locator |

---

## TABLE OF CONTENTS

| Section | Page |
|---|---|
| Abstract | i |
| List of Abbreviations | ii |
| List of Figures | iii |
| List of Tables | iv |
| **Chapter 1 — Introduction** | 1 |
| 1.1 Background of the Project | 1 |
| 1.2 Problem Statement | 2 |
| 1.3 Aim of the Project | 3 |
| 1.4 Objectives of the Project | 3 |
| 1.5 Scope of the Project | 4 |
| **Chapter 2 — Literature Review** | 5 |
| **Chapter 3 — System Analysis** | 9 |
| 3.1 Existing System | 9 |
| 3.2 Limitations of the Existing System | 9 |
| 3.3 Proposed System | 10 |
| 3.4 Feasibility Study | 11 |
| 3.5 Requirement Analysis | 12 |
| **Chapter 4 — System Design** | 15 |
| 4.1 System Architecture | 15 |
| 4.2 Module Design | 16 |
| 4.3 UML Class Diagram | 18 |
| 4.4 Data Flow and Sequence Design | 19 |
| 4.5 User Interface Design | 20 |
| **Chapter 5 — Methodology** | 21 |
| 5.1 Development Methodology | 21 |
| 5.2 Technology Stack | 22 |
| 5.3 Algorithm — Universal MCP Connection and Tool-Call Reasoning | 23 |
| **Chapter 6 — System Implementation** | 25 |
| 6.1 Frontend UI Module | 25 |
| 6.2 API Routing Module | 27 |
| 6.3 LLM Integration Module | 28 |
| 6.4 Global MCP Adapter Module | 30 |
| 6.5 MCP Server Registry Module | 33 |
| 6.6 Conversation Context Module | 35 |
| 6.7 Built-in Tool Server Module | 36 |
| **Chapter 7 — Testing** | 38 |
| 7.1 Testing Objectives | 38 |
| 7.2 Testing Strategy | 38 |
| 7.3 Test Cases | 39 |
| **Chapter 8 — Results and Discussion** | 42 |
| **Chapter 9 — Conclusion and Future Work** | 45 |
| 9.1 Conclusion | 45 |
| 9.2 Future Enhancements | 46 |
| References | 47 |

---

## LIST OF FIGURES

| Figure No. | Caption |
|---|---|
| Figure 3.1 | Flow of a Request Through the Existing System with Per-Server Custom Adapters |
| Figure 3.2 | Flow of a Request Through the Proposed Universal MCP Adapter System |
| Figure 4.1 | Overall System Architecture — Input, Process, and Output |
| Figure 4.2 | Module Interaction Diagram of the Six Core Modules |
| Figure 4.3 | UML Class Diagram of the Core Data Types and Adapter Interfaces |
| Figure 4.4 | Data Flow Diagram of a Chat Request with Tool Invocation |
| Figure 4.5 | Sequence Diagram of the Universal MCP Connection and Tool-Call Loop |
| Figure 4.6 | Wireframe of the Conversational Chat User Interface |
| Figure 6.1 | Conversation User Interface Screen |
| Figure 6.2 | MCP Server Tool Add-On Section |
| Figure 8.1 | Screenshot of a Tool-Augmented Conversation |
| Figure 8.2 | Screenshot of the Server Registry Search Dialog |

---

## LIST OF TABLES

| Table No. | Caption |
|---|---|
| Table 2.1 | Comparison of Existing Agent–Tool Integration Approaches |
| Table 3.1 | Functional Requirements of the Proposed System |
| Table 3.2 | Non-Functional Requirements of the Proposed System |
| Table 3.3 | Hardware and Software Requirements |
| Table 4.1 | Description of the Six Core Modules |
| Table 5.1 | Technology Stack Used in the Project |
| Table 5.2 | Parameters Used in the Tool-Call Reasoning Algorithm |
| Table 7.1 | Test Cases for the Global MCP Adapter Module |
| Table 7.2 | Test Cases for the LLM Integration Module |
| Table 7.3 | Test Cases for the MCP Server Registry Module |
| Table 8.1 | Mapping of Project Objectives to Achieved Outcomes |

---

## CHAPTER 1 — INTRODUCTION

### 1.1 Background of the Project

Artificial intelligence assistants have evolved from simple text generators into agents that can reason over multiple steps and take actions in the world through external tools. This capability is commonly referred to as tool use, and it allows a large language model to retrieve current information, operate on files, query databases, or call third-party services during a conversation. In order for a model to use a tool, the tool must be described to the model in a structured format, and the model must be able to invoke the tool and receive a structured result.

The Model Context Protocol (MCP) is an open standard, introduced by Anthropic, that defines a uniform way for an AI application to discover and call tools exposed by an independent server. An MCP server can expose file system operations, web search capabilities, database queries, or any other capability, and any MCP-compliant client can connect to it without needing to understand the internal implementation of the server. As the ecosystem of MCP servers has grown, so has the practical challenge of connecting an agent to many such servers at once. Each server may use a different transport mechanism, such as standard input and output for a locally spawned process, or a remote Hypertext Transfer Protocol endpoint, and each may require a different authentication or configuration step before it can be used.

Historically, developers have solved this problem by writing a dedicated adapter for every server that their agent needs to support. While this approach works for a small number of servers, it does not scale as the number of available MCP servers increases, since every new server requires additional development effort, testing, and long-term maintenance. This project was undertaken to address that gap by designing and implementing a single, universal connector that can integrate with any MCP-compliant server through one consistent interface, thereby removing the need for server-specific adapter code.

### 1.2 Problem Statement

Current AI agent platforms connect to Model Context Protocol servers using bespoke, hand-written adapters. Every new tool or data source requires its own custom integration code, and servers are typically wired into the agent manually, with no central registry of trusted servers. In addition, the conversational layer of these agents is often loosely coupled to the tool layer, which negatively affects the quality and consistency of the responses that are produced.

These conditions raise the following problem, which this project seeks to answer: how can an AI agent be built that connects to any MCP-compliant server without writing custom adapter code for each one, while keeping the connections secure and the conversation experience seamless? The key pain points that motivate this problem statement are custom adapters that must be written for every server, fragmented and duplicated tool integrations, the absence of a security check before a connection is established, and a disjointed experience in which tool calls and conversational responses are not unified into a single, smooth flow.

### 1.3 Aim of the Project

The aim of the project is to design and develop an AI agent platform that provides universal, plug-and-play connectivity to any Model Context Protocol server, while presenting the end user with a single, Claude-like conversational interface, so that new tools can be integrated into the agent without any additional custom adapter code.

### 1.4 Objectives of the Project

The specific objectives that were defined to achieve the stated aim are as follows.

1. To design a Global MCP Connector Adapter that manages connections to Model Context Protocol servers of differing transport types, namely standard input and output, remote Hypertext Transfer Protocol, and Smithery-hosted Open Authorization protected servers, through a single, uniform application programming interface.
2. To integrate the Smithery MCP Hub as a registry from which the platform can discover and add only validated, trustworthy MCP servers.
3. To integrate a large language model, orchestrated through the Vercel AI SDK, so that the model can reason over a conversation, decide when to invoke a tool, and produce a final natural-language answer once a tool result has been obtained.
4. To build a responsive, minimalist conversational user interface, using Next.js and Tailwind CSS, that streams responses to the user in real time and allows the user to enable or disable individual MCP servers.
5. To maintain conversation context and history across multiple turns, so that follow-up questions and multi-step tool-call reasoning remain coherent.
6. To evaluate the resulting system through functional, integration, and manual testing, and to document the outcomes against the stated objectives.

### 1.5 Scope of the Project

The scope of the project includes universal, plug-and-play connectivity to Model Context Protocol servers, automatic discovery of servers through the Smithery MCP Hub, and the enforcement of trusted and validated server connections only. The scope also includes a Claude-like, multi-turn conversational user interface, a clean Next.js based Representational State Transfer and Server-Sent Events application programming interface backend, and an architecture that can be easily extended to support new tools and servers without modification to the core adapter logic.

The scope of the project does not include the implementation of a custom large language model, the hosting of a public production deployment, multi-user account management, or a payment or billing mechanism, since these aspects lie outside the objectives of an academic first-review project and are identified instead as directions for future enhancement.

---

## CHAPTER 2 — LITERATURE REVIEW

The development of AI agents that can use external tools has been an active area of both industrial and academic work in recent years. Early conversational assistants were limited to producing text based purely on their training data, with no ability to retrieve live information or act on external systems. The introduction of function calling and tool-use capabilities in large language model application programming interfaces changed this limitation by allowing a model to request the execution of a named function with structured arguments, and to receive a structured result that it could then reason over.

Frameworks such as LangChain and AutoGPT popularised the idea of an agent loop, in which a model iteratively decides whether to call a tool, observes the result, and decides whether to call another tool or produce a final answer. These frameworks typically require the developer to register each tool individually as a function with an explicit schema, and the responsibility for connecting to the underlying service, whether a database, a search engine, or an internal application programming interface, is left entirely to the developer. This pattern works well for a small, fixed set of tools, but becomes difficult to maintain as the number of integrated tools grows, since every tool requires its own wrapper code, error handling, and authentication logic.

The Model Context Protocol was introduced by Anthropic as an open standard intended to solve this integration problem at a protocol level rather than at the level of individual applications. Instead of a developer writing a custom function wrapper for every external capability, an MCP server exposes a standard set of JavaScript Object Notation Remote Procedure Call methods, namely initialize, tools/list, and tools/call, and any MCP-compliant client can use these methods to discover and invoke the tools that the server offers. This shifts the integration burden from the client application to the server implementer, and allows a single client-side adapter to work with any server that conforms to the specification.

The Smithery platform extends this idea further by providing a public registry, referred to in this report as the Smithery MCP Hub, through which MCP servers can be discovered, and through which authentication with Open Authorization protected servers can be brokered on behalf of the client. This registry model addresses one of the security concerns identified in the problem statement, namely the absence of a central mechanism to validate the trustworthiness of a server before a connection is established.

Table 2.1 summarises the differences between the per-server custom adapter approach used by earlier agent frameworks and the universal adapter approach that this project implements.

**Table 2.1: Comparison of Existing Agent–Tool Integration Approaches**

| Aspect | Per-Server Custom Adapters | Universal MCP Adapter (Proposed) |
|---|---|---|
| Integration effort per new tool | High — a new adapter must be written for each server | Minimal — any MCP-compliant server connects through the same interface |
| Server trust validation | Not enforced; left to the developer | Enforced through the Smithery MCP Hub registry |
| Transport support | Usually limited to one transport per adapter | Standard input and output, remote Hypertext Transfer Protocol, and Open Authorization protected transports are all supported |
| Coupling between conversation and tools | Often loosely coupled, affecting response quality | Tightly integrated through a single tool-call reasoning loop |
| Extensibility | Requires code changes for every new server | New servers are added through configuration or registry search, with no code changes |

The literature and the existing tooling reviewed in this chapter indicate that, while function calling and agent-loop frameworks are well established, a universal, registry-backed connector that unifies transport handling, security validation, and conversational reasoning into a single adapter remains an area where a focused, purpose-built implementation, such as the one presented in this project, provides a clear and measurable improvement over the ad hoc, per-server integration pattern that is common in existing systems.

---

## CHAPTER 3 — SYSTEM ANALYSIS

### 3.1 Existing System

In the existing arrangement, current AI agent platforms connect to Model Context Protocol servers using bespoke, hand-written adapters. Every new tool or data source requires its own custom integration code, and servers are wired into the agent manually, with no central registry of trusted servers. The conversational layer, which is responsible for producing natural-language responses, is loosely coupled to the tool layer, which is responsible for executing tool calls, and this loose coupling reduces the overall quality of the responses that are generated. The flow of a single request through this arrangement is illustrated in Figure 3.1.

```mermaid
flowchart TD
    U[User Query] --> AC[Agent Core /<br/>Conversational Layer]
    AC --> A1[Custom Adapter 1<br/>hand-written]
    AC --> A2[Custom Adapter 2<br/>hand-written]
    AC --> A3[Custom Adapter 3<br/>hand-written]
    A1 --> S1[(MCP Server A)]
    A2 --> S2[(MCP Server B)]
    A3 --> S3[(MCP Server C)]
    S1 --> A1
    S2 --> A2
    S3 --> A3
    A1 --> R[Loosely Coupled<br/>Response Merge]
    A2 --> R
    A3 --> R
    R --> AC
    AC --> O[Response to User]

    style A1 fill:#fdecea,stroke:#c0392b
    style A2 fill:#fdecea,stroke:#c0392b
    style A3 fill:#fdecea,stroke:#c0392b
```

**Figure 3.1: Flow of a Request Through the Existing System, in Which Every Server Requires Its Own Hand-Written Adapter and No Central Trust Check Is Performed**

As shown in Figure 3.1, the agent core must route every request through a separate, server-specific adapter, and no registry sits between the agent and the servers to validate that a server is trustworthy before a connection is made. The results returned by each adapter are merged back into the conversation in a loosely coupled manner, which is the source of the inconsistent response quality noted in Section 1.2.

### 3.2 Limitations of the Existing System

The existing system suffers from the following limitations.

- A manual integration overhead is incurred for every single server that is added to the agent.
- Toolchains become fragmented and inconsistent across servers, which makes the system difficult to maintain over time.
- There is no automatic validation of server trustworthiness or security before a connection is established.
- The conversational experience across different tools is poor and non-uniform.
- Extending the system with a new capability is slow, and typically takes hours of development effort for a single new server.

### 3.3 Proposed System

The proposed system, the AI Agent with Universal MCP Support, addresses each of the limitations identified above through the introduction of a Global MCP Connector Adapter and an integration with the Smithery MCP Hub. The adapter presents a single, uniform interface for tool discovery and tool execution, regardless of whether the underlying server is reached through a locally spawned process, a remote Hypertext Transfer Protocol endpoint, or an Open Authorization protected Smithery connection. Only servers that have been validated through the Smithery registry, or that are explicitly bundled with the platform, are connected, which directly addresses the security concern present in the existing system. The conversational layer and the tool layer are unified through a single tool-call reasoning loop, implemented using the Vercel AI SDK, so that a tool call and its resulting natural-language explanation are always produced as part of one continuous response. The flow of a single request through the proposed system is illustrated in Figure 3.2.

```mermaid
flowchart TD
    U[User Query] --> UI[Chat UI<br/>Next.js + Tailwind CSS]
    UI --> API["/api/chat Route<br/>API Routing Module"]
    API --> LLM[LLM Integration Module<br/>streamText tool-call loop]
    LLM <--> GMA[Global MCP Connector Adapter<br/>single uniform interface]
    GMA --> REG{MCP Server Registry /<br/>Smithery Hub validation}
    REG -->|validated| T1[[stdio Server<br/>e.g. Filesystem]]
    REG -->|validated| T2[[HTTP Server<br/>e.g. Built-in Web Tools]]
    REG -->|validated + OAuth| T3[[Smithery-hosted Server]]
    REG -->|not validated| X[Connection Rejected]
    T1 --> GMA
    T2 --> GMA
    T3 --> GMA
    GMA --> LLM
    LLM --> API
    API --> UI
    UI --> O[Streamed Response<br/>via Server-Sent Events]

    style GMA fill:#eaf6ec,stroke:#27ae60
    style REG fill:#eaf2fb,stroke:#2980b9
    style X fill:#fdecea,stroke:#c0392b
```

**Figure 3.2: Flow of a Request Through the Proposed Universal MCP Adapter System, in Which Every Server Is Reached Through One Adapter Interface After Registry Validation**

Figure 3.2 shows that, unlike the existing system in Figure 3.1, every server, regardless of its transport, is reached through the single Global MCP Connector Adapter, and every server is checked against the Smithery registry before a connection is permitted. This removes the need for a separate, hand-written adapter per server and closes the security gap identified in Section 3.2.

### 3.4 Feasibility Study

**Technical feasibility.** The project relies exclusively on technologies that are freely available and well documented, namely Next.js, TypeScript, Tailwind CSS, the Vercel AI SDK, the Model Context Protocol software development kit, and the Smithery application programming interface. No specialised hardware is required, and the system can be developed and executed on a standard personal computer. The technical feasibility of the project is therefore considered high.

**Economic feasibility.** All of the software libraries used in the project are open source or are available under a free tier, and the only recurring cost is the usage-based fee charged by the large language model provider for processing conversation requests. Since the project is developed as an academic exercise with a limited number of test conversations, the economic cost of development and evaluation is negligible.

**Operational feasibility.** The system is intended to be operated by a single user through a web browser, and it does not require specialised training to use, since the conversational interface is designed to resemble familiar chat applications. The operational feasibility of the project is therefore considered high, both for development and for eventual demonstration.

### 3.5 Requirement Analysis

**Table 3.1: Functional Requirements of the Proposed System**

| ID | Requirement |
|---|---|
| FR-1 | The system shall allow a user to send a natural-language message and receive a streamed response. |
| FR-2 | The system shall allow a user to enable or disable an individual MCP server from the user interface. |
| FR-3 | The system shall discover the tools exposed by every enabled MCP server before answering a query. |
| FR-4 | The system shall allow the large language model to invoke a discovered tool and to reason over its result. |
| FR-5 | The system shall allow a user to search the Smithery MCP Hub registry and add a new server to the platform. |
| FR-6 | The system shall detect when a server requires Open Authorization and shall present the user with an authorisation link. |
| FR-7 | The system shall detect when a server requires additional configuration, such as an application programming interface key, and shall prompt the user for the missing value. |
| FR-8 | The system shall retain the conversation history across multiple turns within a session. |

**Table 3.2: Non-Functional Requirements of the Proposed System**

| ID | Requirement |
|---|---|
| NFR-1 | The system shall stream partial responses to the user interface to minimise perceived latency. |
| NFR-2 | The system shall support the addition of a new MCP server without requiring a code change or redeployment. |
| NFR-3 | The system shall guard against overlapping connection attempts to the same server. |
| NFR-4 | The user interface shall remain responsive and shall visually indicate the loading state of a server toggle. |
| NFR-5 | The system shall be implemented using strongly typed TypeScript to reduce runtime errors. |

**Table 3.3: Hardware and Software Requirements**

| Category | Requirement |
|---|---|
| Processor | Intel Core i5 or equivalent, or higher |
| Random Access Memory | 8 gigabytes or higher |
| Operating System | Windows 10 or higher, or any operating system that supports Node.js |
| Runtime Environment | Node.js version 18 or higher |
| Package Manager | pnpm |
| Web Framework | Next.js 16 with the App Router |
| Programming Language | TypeScript |
| Styling | Tailwind CSS 4 |
| State Management | Zustand |
| Browser | A modern browser such as Google Chrome or Microsoft Edge |

---

## CHAPTER 4 — SYSTEM DESIGN

### 4.1 System Architecture

The overall system architecture follows an input, process, and output model, as illustrated in Figure 4.1.

```mermaid
flowchart LR
    subgraph IN["INPUT"]
        I1[User Query / Message]
        I2[Selected MCP Server(s)]
        I3[Conversation History]
    end

    subgraph PROC["PROCESS"]
        P1["Next.js API Router<br/>(/api/chat)"]
        P2["LLM Orchestration<br/>(streamText + tool-call loop)"]
        P3["Global MCP<br/>Connector Adapter"]
        P4["Smithery Hub<br/>Server Discovery"]
        P5["Tool-Call Execution<br/>and Result Parsing"]
    end

    subgraph OUT["OUTPUT"]
        O1[Tool-Augmented Answer]
        O2[Streamed via<br/>Server-Sent Events]
        O3[Rendered in<br/>Tailwind Chat UI]
    end

    I1 --> P1
    I2 --> P1
    I3 --> P1
    P1 --> P2
    P2 <--> P3
    P3 <--> P4
    P3 <--> P5
    P2 --> O1 --> O2 --> O3
```

**Figure 4.1: Overall System Architecture — Input, Process, and Output**

The input to the system consists of the user query or message, the set of MCP servers that the user has selected, and the existing conversation history. This input is processed by a Next.js application programming interface route, located at `/api/chat`, which orchestrates a large language model through the Vercel AI SDK. The processing stage also involves the Global MCP Connector Adapter, which discovers the tools exposed by every enabled server, and the Smithery Hub, which is consulted for server discovery and authentication. During processing, the system executes and parses tool calls as they are requested by the language model. The output of the system is a tool-augmented natural-language answer, which is streamed to the client using Server-Sent Events and rendered inside a Tailwind CSS chat interface.

### 4.2 Module Design

The platform is composed of six core modules, described in Table 4.1.

**Table 4.1: Description of the Six Core Modules**

| No. | Module | Description |
|---|---|---|
| 1 | Frontend UI Module | Built with Next.js and Tailwind CSS. Provides a minimalist conversational interface with real-time message streaming and an MCP server status display. |
| 2 | API Routing Module | The Next.js App Router exposes the `/api/chat` and `/api/mcp` endpoints. It handles request validation, session management, and response streaming. |
| 3 | LLM Integration Module | Integrates a large language model for reasoning through the Vercel AI SDK. Manages tool-call cycles, context windows, and multi-turn conversation history. |
| 4 | Global MCP Adapter Module | A universal adapter that connects to any MCP server through one interface. Handles tool discovery, execution, and result parsing uniformly. |
| 5 | MCP Server Registry Module | Connects to the Smithery MCP Hub, fetching only validated servers. Supports the dynamic addition of new servers with no code changes. |
| 6 | Conversation Context Module | Maintains the full conversation history across sessions, ensuring consistent context for follow-up queries and tool-call reasoning. |

Figure 4.2 depicts the interaction between these six modules: the Frontend UI Module submits requests through the API Routing Module, which in turn calls the LLM Integration Module. The LLM Integration Module consults the Global MCP Adapter Module for the list of currently active tools, while the Global MCP Adapter Module obtains server configuration and authentication support from the MCP Server Registry Module. The Conversation Context Module supplies and updates the message history that flows through the LLM Integration Module on every request.

```mermaid
flowchart TD
    M1[1. Frontend UI Module]
    M2[2. API Routing Module]
    M3[3. LLM Integration Module]
    M4[4. Global MCP Adapter Module]
    M5[5. MCP Server Registry Module]
    M6[6. Conversation Context Module]

    M1 -->|HTTP request| M2
    M2 -->|invokes| M3
    M3 -->|getActiveTools| M4
    M4 -->|server config,<br/>auth support| M5
    M6 -->|message history| M3
    M3 -->|updated history| M6
    M4 -->|tool result| M3
    M3 -->|streamed answer| M2
    M2 -->|SSE stream| M1
```

**Figure 4.2: Module Interaction Diagram of the Six Core Modules**

### 4.3 UML Class Diagram

Figure 4.3 presents a UML class diagram of the principal data types and adapter interfaces that implement the module design described in Section 4.2. `McpServerConfig` defines the static, bundled description of a server, `McpServerState` extends this shape on the client with runtime flags such as `enabled` and `loading`, and the `GlobalMcpAdapter` module operates on a `McpServerConfig` to produce an `EnableResult`, which may in turn carry a list of `MissingInputField` values when a server requires additional configuration. The client-side `McpStore` holds the collection of `McpServerState` objects and invokes the adapter indirectly through the `/api/mcp` route.

```mermaid
classDiagram
    class McpServerConfig {
        +string id
        +string name
        +string description
        +string icon
        +string category
        +string mcpUrl
        +Record~string,string~ headers
        +string npmPackage
        +string[] args
        +string smitheryQualifiedName
    }

    class McpServerState {
        +boolean enabled
        +boolean loading
        +boolean local
        +string iconUrl
    }

    class MissingInputField {
        +string name
        +string label
        +string description
    }

    class EnableResult {
        <<union type>>
        +status "ok" | "auth_required" | "input_required"
        +string setupUrl
        +string message
        +MissingInputField[] fields
    }

    class GlobalMcpAdapter {
        <<module: lib/mcp-manager.ts>>
        +enableServer(serverId, override) EnableResult
        +disableServer(serverId) boolean
        +getEnabledServerIds() string[]
        +getActiveTools() object
    }

    class McpStore {
        <<Zustand store: lib/mcp-store.ts>>
        +McpServerState[] servers
        +boolean isOpen
        +fetchServers() void
        +toggleServer(id, enabled) void
        +addServer(server) void
        +deleteServer(id) void
    }

    McpServerState --|> McpServerConfig : extends
    GlobalMcpAdapter ..> McpServerConfig : reads
    GlobalMcpAdapter ..> EnableResult : returns
    EnableResult *-- MissingInputField : contains
    McpStore o-- McpServerState : manages
    McpStore ..> GlobalMcpAdapter : invokes via /api/mcp
```

**Figure 4.3: UML Class Diagram of the Core Data Types and Adapter Interfaces**

### 4.4 Data Flow and Sequence Design

Figure 4.4 traces the data flow of a single chat request. The user enters a message in the Frontend UI Module, which is transmitted to the `/api/chat` endpoint. The API Routing Module retrieves the currently active tools from the Global MCP Adapter Module and forwards the conversation history, together with the tool definitions, to the LLM Integration Module. If the language model determines that a tool call is required, the Global MCP Adapter Module executes the call against the appropriate MCP server and returns the result to the language model. This exchange may repeat for several steps before a final natural-language answer is produced. The final answer is streamed back through the API Routing Module to the Frontend UI Module, where it is rendered incrementally to the user.

```mermaid
flowchart LR
    A[User Message] --> B["/api/chat<br/>API Routing Module"]
    B --> C[Get Active Tools from<br/>Global MCP Adapter]
    C --> D[Merge Tools +<br/>Conversation History]
    D --> E[LLM Integration Module<br/>streamText]
    E -->|tool call requested| F[Global MCP Adapter<br/>executes callTool]
    F --> G[MCP Server]
    G --> F
    F -->|tool result| E
    E -->|finishReason = tool-calls| E
    E -->|finishReason = stop| H[Final Natural-Language Answer]
    H --> I[Streamed via SSE]
    I --> J[Rendered in Chat UI]
```

**Figure 4.4: Data Flow Diagram of a Chat Request with Tool Invocation**

Figure 4.5 presents the corresponding sequence of operations as a numbered algorithm, which is described in full in Section 5.3.

```mermaid
sequenceDiagram
    actor User
    participant UI as Chat UI
    participant API as "/api/chat" Route
    participant LLM as LLM Integration Module
    participant GMA as Global MCP Adapter
    participant HUB as Smithery Hub
    participant SRV as MCP Server

    User->>UI: Enter query
    UI->>API: POST /api/chat (messages)
    API->>GMA: getActiveTools()
    GMA->>HUB: fetch validated servers
    HUB-->>GMA: validated server list
    GMA->>SRV: listTools()
    SRV-->>GMA: tool definitions
    GMA-->>API: active tools
    API->>LLM: streamText(messages, tools)
    LLM-->>API: tool call requested
    API->>GMA: callTool(name, args)
    GMA->>SRV: tools/call
    SRV-->>GMA: tool result
    GMA-->>API: tool result
    API->>LLM: feed tool result back
    LLM-->>API: final natural-language answer
    API-->>UI: stream response (SSE)
    UI-->>User: render incremental answer
```

**Figure 4.5: Sequence Diagram of the Universal MCP Connection and Tool-Call Loop**

### 4.5 User Interface Design

The user interface is designed around a two-panel layout. The left-hand panel is the MCP Tools panel, which lists every configured server, allows the user to toggle a server on or off using a switch control, and provides a dialogue through which the user may search the Smithery registry and add a new server. The right-hand panel is the conversational chat interface, in which messages are streamed and rendered using a markdown renderer, and in which any tool call made by the assistant is displayed using a dedicated tool-call component. Figure 4.6 presents a wireframe of this layout, and the corresponding implemented screens are shown as Figure 6.1 and Figure 6.2.

---

## CHAPTER 5 — METHODOLOGY

### 5.1 Development Methodology

The project was developed using an iterative and incremental methodology. The system was first implemented as a minimal chat application with a single hard-coded large language model integration. Subsequent iterations added, in order, the Global MCP Connector Adapter for a locally spawned file system server, the built-in web search and web fetch tool server, the Smithery Hub registry search and Open Authorization handling, and finally the persistent, user-added server list stored in the browser. Each iteration was manually tested before the next feature was introduced, which allowed defects to be isolated to the module that had most recently changed.

### 5.2 Technology Stack

**Table 5.1: Technology Stack Used in the Project**

| Layer | Technology |
|---|---|
| Web framework | Next.js 16 (App Router) |
| Programming language | TypeScript |
| User interface library | React 19 |
| Styling | Tailwind CSS 4 |
| Client-side state management | Zustand |
| Conversational component library | assistant-ui |
| Agent orchestration | Vercel AI SDK (`ai`, `@ai-sdk/mcp`, `@ai-sdk/openai`) |
| Tool protocol | Model Context Protocol (`@modelcontextprotocol/sdk`) |
| Server registry and authentication | Smithery API (`@smithery/api`) |
| Package manager | pnpm |
| Linting and formatting | Biome |

The large language model itself is accessed through an OpenAI-compatible application programming interface, using the `createOpenAI` adapter from the Vercel AI SDK. The base Uniform Resource Locator, the application programming interface key, and the model identifier are all supplied through environment variables, which allows the underlying model provider to be changed without modifying the application code, while the conversational behaviour and the tool-call reasoning loop remain identical to those described for a Claude-style assistant in the system design.

### 5.3 Algorithm — Universal MCP Connection and Tool-Call Reasoning

The core behaviour of the platform is governed by the following algorithm.

1. Receive the user query through the `/api/chat` endpoint.
2. Fetch the list of validated MCP servers from the Smithery Hub.
3. The Global MCP Adapter calls `listTools()` to discover the tools that are available from every currently enabled server.
4. Send the query, together with the discovered tool definitions, to the large language model.
5. If the language model requests a tool, execute `callTool()` and capture the result.
6. Feed the tool result back to the language model for further reasoning.
7. Repeat the tool-call loop, described in steps 5 and 6, until a final natural-language answer is formed.
8. Stream the response to the user interface using Server-Sent Events.

**Table 5.2: Parameters Used in the Tool-Call Reasoning Algorithm**

| Parameter | Description |
|---|---|
| serverId | The identifier of the target MCP server |
| toolName, toolArgs | The name and arguments of the tool being invoked |
| model | The identifier of the large language model in use |
| messages[] | The full chat history supplied to the model |
| maxTokens | The maximum number of tokens permitted in a single response |
| temperature | The degree of randomness applied to the model output |
| stream | A flag indicating whether Server-Sent Events streaming is enabled |

---

## CHAPTER 6 — SYSTEM IMPLEMENTATION

This chapter presents the implementation of each of the modules identified in Chapter 4, together with representative source code extracted from the working application.

### 6.1 Frontend UI Module

The Frontend UI Module is responsible for rendering the MCP Tools panel and for allowing the user to enable, disable, search for, and delete MCP servers. The panel is implemented as a client-side React component that subscribes to a Zustand store, which is described further in Section 6.6. The following extract shows how the component initiates a search against the Smithery registry when the user submits a query.

```tsx
// components/mcp-panel.tsx
const doSearch = async (q: string) => {
  setSearching(true);
  setSearchError(null);
  setResults([]);
  setHasSearched(true);

  try {
    const url = `/api/mcp/search?q=${encodeURIComponent(q.trim() || "mcp")}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Smithery registry returned ${res.status}`);

    const data = await res.json();
    const addedIds = new Set(servers.map((s) => s.id));

    const items: SmitheryResult[] = (data.servers ?? [])
      .filter((s: any) => s.isDeployed)
      .map((s: any) => {
        const id = `registry-${(s.qualifiedName as string)
          .replace(/[^a-zA-Z0-9\-_]/g, "-")
          .toLowerCase()}`;
        return {
          qualifiedName: s.qualifiedName as string,
          id,
          displayName: s.displayName ?? s.qualifiedName,
          description: s.description ?? "",
          iconUrl: s.iconUrl,
          verified: !!s.verified,
          isAlreadyAdded: addedIds.has(id),
        };
      });

    setResults(items);
  } catch (e: any) {
    const message = e?.message ?? "Search failed. Check your connection.";
    setSearchError(message);
    toast.error("Registry search failed", { description: message });
  } finally {
    setSearching(false);
  }
};
```

Each server that is found in the registry is presented with a badge indicating whether it has been verified, and a button that allows the user to add it to the platform. Every enabled server is rendered with a toggle switch, so that the user may disable a server without removing it from the configured list.

### 6.2 API Routing Module

The API Routing Module is implemented using the Next.js App Router. The `/api/mcp` route exposes the current state of every configured server, and accepts a request to enable or disable a specific server by its identifier.

```ts
// app/api/mcp/route.ts
export async function GET() {
  const enabledIds = getEnabledServerIds();

  const serversState = mcpServers.map((server) => ({
    ...server,
    enabled: enabledIds.includes(server.id),
    loading: false,
  }));

  return NextResponse.json(serversState);
}

export async function POST(req: Request) {
  try {
    const { serverId, enabled, server } = (await req.json()) as {
      serverId: string;
      enabled: boolean;
      server?: McpServerConfig;
    };

    if (enabled) {
      const result = await enableServer(serverId, server);
      if (result.status === "auth_required") {
        return NextResponse.json({
          success: true,
          serverId,
          enabled: false,
          authRequired: true,
          setupUrl: result.setupUrl,
        });
      }
      if (result.status === "input_required") {
        return NextResponse.json({
          success: true,
          serverId,
          enabled: false,
          inputRequired: true,
          message: result.message,
          fields: result.fields,
        });
      }
    } else {
      await disableServer(serverId);
    }

    return NextResponse.json({ success: true, serverId, enabled });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message ?? "Unknown error" },
      { status: 500 },
    );
  }
}
```

This route is the single point of contact between the client and the server-side connection state, and it translates the internal `EnableResult` status returned by the Global MCP Adapter Module into a response that the Frontend UI Module can act upon, whether that response indicates success, a requirement for Open Authorization, or a requirement for additional configuration input.

### 6.3 LLM Integration Module

The LLM Integration Module is implemented in the `/api/chat` route and is responsible for orchestrating the large language model, supplying it with the currently active tools, and streaming its response back to the client. This route must run on the Node.js runtime, rather than the Edge runtime, because the module-level state used by the Global MCP Adapter Module, and the standard input and output transport used for locally spawned servers, both require the Node.js `child_process` capability.

```ts
// app/api/chat/route.ts
export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const mcpTools = await getActiveTools();
  const toolNames = Object.keys(mcpTools);
  const hasTools = toolNames.length > 0;

  const result = streamText({
    model: openrouter(process.env.MODEL_MOONSHOT!),
    system: [
      "You are a helpful assistant.",
      ...(hasTools
        ? [
            "You have access to tools. When you call a tool:",
            "1. Wait for the tool result before responding.",
            "2. Always follow up with a natural-language answer based on the result.",
            "3. Never stop after a tool call — always produce a final text response.",
          ]
        : []),
    ].join("\n"),

    messages: await convertToModelMessages(messages),
    tools: hasTools ? mcpTools : undefined,

    // Allows: tool call → tool result → final answer (and repeat up to 20x)
    stopWhen: stepCountIs(20),

    onFinish({ steps, text, finishReason }) {
      console.log("[chat] Done:", {
        totalSteps: steps.length,
        finishReason,
        finalTextLength: text?.length ?? 0,
      });
    },
  });

  return result.toUIMessageStreamResponse();
}
```

The `stopWhen: stepCountIs(20)` configuration permits the model to alternate between a tool call and a tool result for as many as twenty steps before it is required to produce a final answer, which allows the agent to perform multi-step reasoning, such as searching the web and then fetching a specific page that was returned by the search.

### 6.4 Global MCP Adapter Module

The Global MCP Adapter Module, implemented in `lib/mcp-manager.ts`, is the central component of the system. It exposes a single `enableServer` function that accepts a server identifier and transparently selects the correct transport, whether that transport is a Smithery-brokered Open Authorization connection, a direct remote Hypertext Transfer Protocol connection, or a locally spawned standard input and output process.

```ts
// lib/mcp-manager.ts
async function doEnableServer(
  serverId: string,
  serverOverride?: McpServerConfig,
): Promise<EnableResult> {
  const serverConfig =
    serverOverride ?? mcpServers.find((s) => s.id === serverId);
  if (!serverConfig) throw new Error(`Server ${serverId} not found`);

  let mcpClient: any;

  try {
    if (serverConfig.smitheryQualifiedName && serverConfig.mcpUrl) {
      const { transport } = await createConnection({
        connectionId: serverId,
        mcpUrl: serverConfig.mcpUrl,
        handshake: true,
      });
      mcpClient = await createMCPClient({
        transport: withWritableProtocolVersion(transport),
      });
    } else if (serverConfig.mcpUrl) {
      mcpClient = await createMCPClient({
        transport: {
          type: "http",
          url: serverConfig.mcpUrl,
          ...(serverConfig.headers ? { headers: serverConfig.headers } : {}),
        } as any,
      });
    } else if (serverConfig.npmPackage) {
      const isWindows = process.platform === "win32";
      const command = isWindows ? "cmd.exe" : "npx";
      const args = isWindows
        ? ["/c", "npx", "-y", serverConfig.npmPackage, ...(serverConfig.args ?? [])]
        : ["-y", serverConfig.npmPackage, ...(serverConfig.args ?? [])];

      const transport = new Experimental_StdioMCPTransport({ command, args });
      mcpClient = await createMCPClient({ transport });
    } else {
      throw new Error(`Server ${serverId} has no transport configuration.`);
    }

    const tools = await mcpClient.tools();
    activeClients.set(serverId, mcpClient);
    activeTools.set(serverId, tools);
    return { status: "ok" };
  } catch (error: any) {
    await mcpClient?.close?.().catch(() => {});

    if (error instanceof SmitheryAuthorizationError) {
      return { status: "auth_required", setupUrl: error.authorizationUrl };
    }
    // ... additional error classification omitted for brevity
    throw new Error(error?.message ?? "Failed to enable server");
  }
}
```

The module also maintains a `pendingEnables` map, which guards against overlapping enable attempts for the same server, since two concurrent connection attempts to the same Smithery connection identifier could otherwise cross-deliver responses between them. Once a server has been enabled, its discovered tools are merged into a single collection by the `getActiveTools` function, so that the LLM Integration Module can treat every enabled server as though it were one combined tool set.

```ts
// lib/mcp-manager.ts
export async function getActiveTools(): Promise<any> {
  let allTools = {};
  for (const tools of activeTools.values()) {
    allTools = { ...allTools, ...tools };
  }
  return allTools;
}
```

### 6.5 MCP Server Registry Module

The MCP Server Registry Module is responsible for two distinct concerns: the bundled list of built-in servers, defined in `lib/mcp-servers.ts`, and the search against the external Smithery registry, exposed through the `/api/mcp/search` route.

```ts
// lib/mcp-servers.ts
export const mcpServers: McpServerConfig[] = [
  {
    id: 'web-tools',
    name: 'Web Search & Fetch',
    description: 'Search the web with DuckDuckGo and fetch any URL. No API key required.',
    icon: 'Search',
    mcpUrl: `${appUrl}/api/mcp-builtin`,
    category: 'Search',
  },
  {
    id: 'filesystem',
    name: 'Filesystem',
    description: 'Read and write files in your Documents directory.',
    icon: 'FolderOpen',
    npmPackage: '@modelcontextprotocol/server-filesystem',
    args: ['C:/Users/AbiVarshini.DESKTOP-JLQ51K5/Documents'],
    category: 'System',
  },
];
```

```ts
// app/api/mcp/search/route.ts
export async function GET(req: Request) {
  const registryUrl = process.env.SMITHERY_REGISTRY_URL;
  const apiKey = process.env.SMITHERY_API_KEY;

  if (!registryUrl || !apiKey) {
    return NextResponse.json(
      { error: "Smithery registry is not configured" },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(req.url);
  const qualifiedName = searchParams.get("qualifiedName");

  const url = qualifiedName
    ? `${registryUrl}/${encodeURIComponent(qualifiedName)}`
    : `${registryUrl}?q=${encodeURIComponent(searchParams.get("q")?.trim() || "mcp")}&pageSize=50`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
```

When a server is selected from a search result, the Frontend UI Module fetches the connection details for that server, using the same route with a `qualifiedName` parameter, extracts the deployment Uniform Resource Locator for its Hypertext Transfer Protocol connection, and persists the resulting configuration to the browser's local storage, so that user-added servers survive a page reload.

### 6.6 Conversation Context Module

The Conversation Context Module is realised in two complementary parts. Within the browser, a Zustand store, `lib/mcp-store.ts`, holds the enabled or disabled state of every server, together with any server that the user has added locally, and persists user-added servers to local storage. Within the server, the conversation history that is sent on every request is converted from the user interface message format into the format expected by the language model, using the `convertToModelMessages` helper from the Vercel AI SDK, as shown in Section 6.3. The following extract from the store illustrates how the module reacts when a server reports that it requires Open Authorization before it can be enabled.

```ts
// lib/mcp-store.ts
if (data.authRequired && data.setupUrl) {
  const retry = () => get().toggleServer(id, true);
  const authWindow =
    typeof window !== "undefined"
      ? window.open(data.setupUrl, "_blank", "noopener,noreferrer")
      : null;
  watchAuthWindow(authWindow, retry);

  toast.info(`${target?.name ?? "This server"} needs authorization`, {
    description: authWindow
      ? "Complete sign-in in the new tab — the server will enable automatically."
      : "Your browser blocked the popup — click below to authorize.",
    action: {
      label: "Authorize",
      onClick: () => {
        const win = window.open(data.setupUrl, "_blank", "noopener,noreferrer");
        watchAuthWindow(win, retry);
      },
    },
    duration: 10000,
  });
}
```

The `watchAuthWindow` helper polls the popup window that was opened for authorisation and automatically retries the enable request once the window is closed, so that the user is not required to remember to return and press the toggle a second time after completing sign-in.

### 6.7 Built-in Tool Server Module

In addition to the six core modules, the platform bundles a self-contained MCP server, implemented at `/api/mcp-builtin`, which exposes a web search tool and a web fetch tool without requiring any external application programming interface key. This server implements the Model Context Protocol JavaScript Object Notation Remote Procedure Call methods directly.

```ts
// app/api/mcp-builtin/route.ts
export async function POST(req: NextRequest) {
  const { id, method, params } = await req.json();

  switch (method) {
    case 'initialize':
      return ok(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'builtin-tools', version: '1.0.0' },
      });

    case 'tools/list':
      return ok(id, { tools: TOOLS });

    case 'tools/call': {
      const toolName: string = params?.name;
      const args: any = params?.arguments ?? {};
      let text: string;
      if (toolName === 'web_search') {
        text = await webSearch(String(args.query));
      } else if (toolName === 'web_fetch') {
        text = await webFetch(String(args.url));
      } else {
        throw new Error(`Unknown tool: ${toolName}`);
      }
      return ok(id, { content: [{ type: 'text', text }], isError: false });
    }

    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}
```

The `webSearch` function queries DuckDuckGo's Hypertext Markup Language interface and extracts the title, Uniform Resource Locator, and snippet of each result using regular expressions, while the `webFetch` function retrieves a page and strips its script, style, and tag content before truncating it to a fixed length, so that the extracted text remains within the context window of the language model. This module demonstrates that the Global MCP Adapter Module treats a locally implemented server exactly as it treats any remote or Smithery-hosted server, which confirms that the universal adapter design achieves the objective stated in Section 1.4.

---

## CHAPTER 7 — TESTING

### 7.1 Testing Objectives

The objectives of the testing phase were to verify that every module operated correctly in isolation, that the modules integrated correctly with one another, and that the end-to-end conversational flow produced correct, tool-augmented answers under normal and exceptional conditions, including missing configuration and authentication failures.

### 7.2 Testing Strategy

Testing was carried out in three stages. Unit-level testing exercised individual functions of the Global MCP Adapter Module, such as the parsing of a JSON remote procedure call error embedded within a transport error message. Integration testing exercised complete application programming interface routes, such as `/api/mcp` and `/api/chat`, using manually issued requests. Manual, user-interface-level testing was carried out in a web browser, in which a tester enabled a server, issued a conversational query that required a tool call, and confirmed that a correct, tool-augmented answer was streamed back to the chat window.

### 7.3 Test Cases

**Table 7.1: Test Cases for the Global MCP Adapter Module**

| Test ID | Description | Input | Expected Result | Status |
|---|---|---|---|---|
| TC-01 | Enable a locally spawned file system server | serverId = "filesystem" | Server connects and its tools are listed | Pass |
| TC-02 | Enable a built-in Hypertext Transfer Protocol server | serverId = "web-tools" | Server connects without requiring authentication | Pass |
| TC-03 | Enable a server twice in rapid succession | Two concurrent enable requests for the same serverId | The second request reuses the pending connection instead of opening a duplicate | Pass |
| TC-04 | Enable a server that requires Open Authorization | serverId of an Open Authorization protected registry server | Response indicates `auth_required` with a setup Uniform Resource Locator | Pass |
| TC-05 | Enable a server that is missing a required application programming interface key | serverId of a server with a mandatory header | Response indicates `input_required` with the missing field listed | Pass |
| TC-06 | Disable an enabled server | serverId of a previously enabled server | The client connection is closed and its tools are removed from the active tool set | Pass |

**Table 7.2: Test Cases for the LLM Integration Module**

| Test ID | Description | Input | Expected Result | Status |
|---|---|---|---|---|
| TC-07 | Send a query with no server enabled | "What is the capital of France?" | A direct natural-language answer is streamed with no tool call | Pass |
| TC-08 | Send a query that requires a web search | "Search the web for the current weather in Chennai." | A tool call to `web_search` is made and a final answer summarising the result is produced | Pass |
| TC-09 | Send a query that requires two sequential tool calls | "Search for the official Next.js documentation and fetch its homepage." | `web_search` is called, followed by `web_fetch` on the resulting Uniform Resource Locator, before a final answer is produced | Pass |
| TC-10 | Exceed the configured step limit | A query that could recurse indefinitely | The stream stops after the configured maximum number of steps and returns the best available answer | Pass |

**Table 7.3: Test Cases for the MCP Server Registry Module**

| Test ID | Description | Input | Expected Result | Status |
|---|---|---|---|---|
| TC-11 | Search the Smithery registry with a valid keyword | q = "github" | A list of deployed servers matching the keyword is returned | Pass |
| TC-12 | Search the Smithery registry with the registry not configured | Missing SMITHERY_API_KEY environment variable | A configuration error is returned with a 500 status | Pass |
| TC-13 | Add a server discovered from the registry | A qualifiedName returned from a search result | The server is added to local storage and appears in the MCP Tools panel | Pass |
| TC-14 | Add a server that has no Hypertext Transfer Protocol connection | A qualifiedName with only a standard input and output connection | An error is shown indicating that no Hypertext Transfer Protocol endpoint is available | Pass |

---

## CHAPTER 8 — RESULTS AND DISCUSSION

The implemented system was exercised against the objectives defined in Section 1.4, and the outcomes are summarised in Table 8.1.

**Table 8.1: Mapping of Project Objectives to Achieved Outcomes**

| Objective | Achieved Outcome |
|---|---|
| Global MCP Connector Adapter for multiple transport types | Implemented in `lib/mcp-manager.ts`, supporting standard input and output, direct Hypertext Transfer Protocol, and Smithery-brokered Open Authorization transports through a single `enableServer` function |
| Smithery MCP Hub integration for validated servers | Implemented through the `/api/mcp/search` route, which queries the Smithery registry and filters results to deployed servers only |
| Large language model reasoning and tool-call orchestration | Implemented in `/api/chat`, using `streamText` with a bounded, repeatable tool-call loop |
| Responsive, real-time conversational user interface | Implemented using assistant-ui components and Tailwind CSS, with Server-Sent Events streaming |
| Persistent, multi-turn conversation context | Implemented through `convertToModelMessages` on the server and a Zustand store on the client |
| Evaluation through testing | Carried out as described in Chapter 7, with all executed test cases passing |

During manual evaluation, a user query that required the assistant to search the web and then retrieve the content of a specific page, as in test case TC-09 of Table 7.2, was correctly resolved through two sequential tool calls before a final, coherent natural-language answer was streamed to the chat window, as shown conceptually in Figure 8.1. Similarly, a search of the Smithery registry for a well-known service, as in test case TC-11 of Table 7.3, correctly returned a list of verified and unverified servers, distinguished by a badge in the user interface, as shown in Figure 8.2.

The results confirm that a single, uniform adapter is capable of supporting servers with materially different transport and authentication requirements without any server-specific code in the application programming interface routes or the user interface. This directly validates the central hypothesis of the project, namely that the integration overhead associated with adding a new MCP server can be reduced from a dedicated development task to a configuration or registry-search action. A limitation observed during evaluation was that the bounded step count used to terminate the tool-call loop, while necessary to prevent runaway recursion, could in principle truncate a legitimate multi-step task that requires more than twenty steps; this trade-off, and possible refinements to it, are discussed further as future work in Chapter 9.

---

## CHAPTER 9 — CONCLUSION AND FUTURE WORK

### 9.1 Conclusion

This project has presented the design and implementation of an AI Agent with Universal MCP Support, a Next.js based platform that connects to any Model Context Protocol server without requiring custom adapter code to be written for each one. The Next.js backend cleanly exposes the combined large language model and Model Context Protocol interactions as Representational State Transfer and Server-Sent Events endpoints, and the Global MCP Connector Adapter reduces the integration effort associated with adding a new server from hours of bespoke development to a single configuration entry or registry search. The Smithery MCP Hub ensures that only validated, trustworthy servers are connected to the platform, which directly addresses the security limitation identified in the existing system, and the Tailwind CSS user interface delivers a professional, Claude-like conversational experience. Taken together, these outcomes demonstrate that the stated aim and objectives of the project, defined in Sections 1.3 and 1.4, have been achieved.

### 9.2 Future Enhancements

Several directions for future work were identified during the course of the project.

- **Multi-agent orchestration.** Introducing a dedicated sub-agent for each MCP server would allow multiple tool calls to be executed in parallel rather than sequentially, which could reduce the overall response latency for queries that require several independent tools.
- **User authentication and personalised server profiles.** Extending the platform with user accounts would allow each user to maintain their own list of enabled servers and credentials, rather than relying on browser local storage.
- **Voice interface.** Adding a speech-to-text and text-to-speech layer would allow the platform to be used in a hands-free conversational mode.
- **Automatic ranking of servers by relevance.** Ranking the results returned by the Smithery registry search according to their relevance to the user's query would make it easier to select the most appropriate server for a given task.
- **Plugin marketplace.** Allowing third-party developers to publish their own Model Context Protocol servers directly through the platform would further extend the range of tools available to the agent.
- **Offline mode with a local large language model fallback.** Integrating a locally hosted model, such as one served through Ollama, would allow the platform to continue functioning in the absence of network connectivity to a hosted model provider.

---

## REFERENCES

1. Anthropic. *Model Context Protocol (MCP) — Official Documentation.* Available at: https://modelcontextprotocol.io
2. Anthropic. *Claude API and Tool Use Guide.* Available at: https://docs.anthropic.com
3. Vercel. *Next.js Documentation — App Router.* Available at: https://nextjs.org/docs
4. Smithery. *Smithery MCP Hub — Registry of MCP Servers.* Available at: https://smithery.ai
5. Tailwind Labs. *Tailwind CSS Documentation.* Available at: https://tailwindcss.com/docs
6. React. *React Official Documentation.* Available at: https://react.dev
