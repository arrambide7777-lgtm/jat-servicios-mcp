# JAT — Servicios al Instante (Official MCP Server Connector)

Conector oficial [Model Context Protocol (MCP)](https://modelcontextprotocol.io) para **JAT — Servicios al Instante**, la primera plataforma de servicios a domicilio verificados en México conectable directamente con asistentes y agentes de IA.

- **Cobertura activa:** Comarca Lagunera, México (**Torreón, Gómez Palacio, Lerdo y Matamoros**).
- **36 servicios oficiales en 8 categorías:** plomería, electricidad, minisplit, cerrajería, vulcanizadora móvil, albañilería, impermeabilización, limpieza, fletes, mascotas, mandados, cuidado de adulto mayor y más.
- **$0 MXN para clientes:** sin comisiones ni suscripciones; el cliente cotiza y acuerda directo con el especialista verificado (INE + selfie en vivo).
- **OAuth 2.1 + PKCE nativo** (conexión en 1 clic) y **enlaces borrador de 1 toque sin API key**.

## Conexión Rápida (Recomendada — Streamable HTTP)

| Plataforma | Enlace / Comando |
|---|---|
| **Claude / Dot / ChatGPT (1-clic OAuth 2.1)** | `https://jatbackend-jat.up.railway.app/mcp/connect` |
| **Universal sin cuenta (MCP Streamable HTTP)** | `https://jatbackend-jat.up.railway.app/mcp/public` |
| **Google Gemini (Skill oficial 1 toque)** | `https://gemini.google.com/customize/skills/d/1tYVf16E-EROxAyRBtMvJNkJgfLtEBh0V?usp=sharing` |
| **OpenAPI 3.1 (ChatGPT Actions / REST)** | `https://jatbackend-jat.up.railway.app/openapi-agents.json` |
| **OAuth 2.1 Discovery** | `https://jatbackend-jat.up.railway.app/.well-known/oauth-authorization-server` |
| **A2A Agent Card** | `https://serviciosjat.netlify.app/.well-known/agent-card.json` |
| **Guía interactiva** | `https://serviciosjat.netlify.app/agentes/` |

### Claude Code / Clientes CLI (HTTP directo)

```bash
claude mcp add --transport http jat-servicios https://jatbackend-jat.up.railway.app/mcp/public
```

### Claude Desktop / Cursor / Windsurf (`stdio` ligero)

```json
{
  "mcpServers": {
    "jat-servicios": {
      "command": "node",
      "args": ["bin/jat-mcp.js"],
      "env": {
        "JAT_AGENT_KEY": ""
      }
    }
  }
}
```

> `JAT_AGENT_KEY` es **opcional**. Sin llave puedes consultar el catálogo oficial, ver disponibilidad real por ciudad y generar enlaces prellenados de 1 toque. Para crear/consultar/cancelar solicitudes directamente, genera tu llave personal en **JAT App → Mi Cuenta → Conectar mi Asistente IA** o usa OAuth 2.1 en `/mcp/connect`.

## Herramientas MCP Disponibles

| Herramienta | Requiere auth | Descripción |
|---|---|---|
| `jat_list_services` | No | Lista los 36 servicios oficiales, elegibilidad de garantía y estado de operación |
| `jat_check_availability` | No | Consulta disponibilidad real de especialistas verificados por oficio y ciudad |
| `jat_create_booking_link` | No | Crea un enlace de 1 toque prellenado para abrir en JAT (válido 24 h) |
| `jat_create_service_request` | OAuth / Bearer | Crea una solicitud real a nombre del cliente autorizado |
| `jat_get_request_status` | OAuth / Bearer | Consulta estado en vivo y especialista asignado |
| `jat_cancel_request` | OAuth / Bearer | Cancela una solicitud abierta o pendiente |

## Docker

```bash
docker build -t jat-servicios-mcp .
docker run -i --rm jat-servicios-mcp
```

## Licencia y Soporte

MIT © 2026 JAT — Servicios al Instante · Soporte: `jatserviciosalinstante@muse.ai`
