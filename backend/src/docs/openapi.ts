// Descripción de la API en formato OpenAPI 3.0.
// Swagger UI la convierte en la página interactiva de /api/docs.
// Si añades o cambias un endpoint, actualízalo también aquí.

// Respuesta de error sencilla: { message }
const errorResponse = (description: string, example: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ApiError" },
      example: { message: example },
    },
  },
});

// Respuesta de datos no válidos: { errors: [{ field, message }] }
const validationResponse = {
  description: "Datos no válidos (dice qué campo falla y por qué)",
  content: {
    "application/json": { schema: { $ref: "#/components/schemas/ValidationError" } },
  },
};

// Respuestas que se repiten en las rutas protegidas
const unauthorizedResponse = errorResponse(
  "No hay sesión, ha caducado o el usuario está desactivado",
  "Sesión no válida o caducada. Vuelve a iniciar sesión.",
);
const forbiddenResponse = errorResponse("La sesión no es de un administrador", "No tienes permiso para hacer esto.");
const serverErrorResponse = errorResponse("Error inesperado del servidor", "Error interno del servidor.");

// Respuesta con un usuario: { user }
const userResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: { user: { $ref: "#/components/schemas/User" } },
      },
    },
  },
});

// Parámetros que se repiten en Escaneo, Leads y Mapa
const domainParam = {
  name: "domain",
  in: "path",
  required: true,
  schema: { type: "string" },
  example: "gruporivas.es",
};
const idParam = { name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } };
const filterParams = [
  { name: "sector", in: "query", schema: { type: "string" }, example: "Industria" },
  { name: "ccaa", in: "query", schema: { type: "string" }, example: "Cataluña" },
  { name: "mail", in: "query", schema: { type: "string", enum: ["M365", "Google", "Otro"] } },
  {
    name: "protection",
    in: "query",
    schema: { type: "string", enum: ["Ninguno", "Proofpoint", "Desconocido", "Hornetsecurity"] },
  },
  { name: "nis2", in: "query", schema: { type: "boolean" } },
];

// Respuesta con un lead: { lead }
const leadResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: { type: "object", properties: { lead: { $ref: "#/components/schemas/Lead" } } },
    },
  },
});

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "API de hornet-app",
    version: "1.0.0",
    description:
      "API del MVP para el equipo de ventas de Hornetsecurity (Desafío de Tripulaciones).\n\n" +
      "**Cómo probar las rutas protegidas:** ejecuta primero `POST /api/auth/login` desde esta misma página. " +
      "La sesión se guarda en una cookie (`token`) que el navegador envía solo en las siguientes peticiones: " +
      "no hay que copiar ni pegar ningún token. Para salir, ejecuta `POST /api/auth/logout`.\n\n" +
      "El botón **Authorize** y los candados son solo informativos: no hace falta usarlos.\n\n" +
      "Las rutas de `/api/users` solo funcionan con un usuario administrador.",
  },
  servers: [{ url: "/", description: "Servidor actual" }],
  tags: [
    { name: "Estado", description: "Comprobación de que la API funciona" },
    { name: "Autenticación", description: "Entrar, salir y saber quién eres" },
    { name: "Usuarios", description: "Gestión de usuarios (solo administradores)" },
    { name: "Escaneo", description: "Datos y puntuación de una empresa por su dominio" },
    { name: "Leads", description: "Empresas guardadas por los vendedores (un responsable por empresa)" },
    { name: "Mapa", description: "Mapa de calor de oportunidades y leads sobre el mapa" },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["Estado"],
        summary: "Comprueba el servidor y la base de datos",
        description: "Ruta pública. Render la usa para saber si el servicio está vivo.",
        responses: {
          200: {
            description: "Servidor y base de datos funcionando",
            content: { "application/json": { example: { status: "ok", database: "connected" } } },
          },
          500: {
            description: "El servidor funciona pero no conecta con la base de datos",
            content: { "application/json": { example: { status: "error", database: "disconnected" } } },
          },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Autenticación"],
        summary: "Iniciar sesión",
        description:
          "Si el email y la contraseña son correctos, guarda la sesión en la cookie `token` " +
          "(httpOnly, Secure, SameSite=Strict, dura 2 horas). El token nunca va en el cuerpo de la respuesta.\n\n" +
          "Si falla el email, la contraseña o el usuario está desactivado, el mensaje es siempre el mismo, " +
          "para no revelar qué emails existen.\n\n" +
          "Máximo 10 intentos cada 15 minutos por IP.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", maxLength: 254 },
                  password: { type: "string", minLength: 1, maxLength: 200 },
                },
              },
              example: { email: "admin@empresa.test", password: "tu-contraseña" },
            },
          },
        },
        responses: {
          200: {
            description: "Sesión iniciada. La respuesta incluye la cabecera Set-Cookie con el token.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    user: {
                      type: "object",
                      properties: {
                        id: { type: "integer", example: 1 },
                        email: { type: "string", example: "admin@empresa.test" },
                        role: { type: "string", enum: ["sales", "admin"], example: "admin" },
                      },
                    },
                  },
                },
              },
            },
          },
          400: validationResponse,
          401: errorResponse("Credenciales incorrectas o usuario desactivado", "Email o contraseña incorrectos."),
          429: errorResponse(
            "Demasiados intentos desde la misma IP",
            "Demasiados intentos. Espera unos minutos y vuelve a probar.",
          ),
          500: serverErrorResponse,
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Autenticación"],
        summary: "Cerrar sesión",
        description: "Borra la cookie de sesión. Necesita sesión.",
        security: [{ cookieAuth: [] }],
        responses: {
          204: { description: "Sesión cerrada (respuesta sin contenido)" },
          401: unauthorizedResponse,
          500: serverErrorResponse,
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Autenticación"],
        summary: "Quién soy",
        description: "Devuelve el usuario de la sesión actual. La web la usa al cargar para saber si hay sesión.",
        security: [{ cookieAuth: [] }],
        responses: {
          200: userResponse("Usuario de la sesión"),
          401: unauthorizedResponse,
          500: serverErrorResponse,
        },
      },
    },
    "/api/users": {
      get: {
        tags: ["Usuarios"],
        summary: "Listar usuarios",
        description: "Devuelve todos los usuarios, activos e inactivos. Solo administradores.",
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: "Lista de usuarios",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    users: {
                      type: "array",
                      items: {
                        allOf: [
                          { $ref: "#/components/schemas/User" },
                          { type: "object", properties: { activeLeads: { type: "integer", example: 2 } } },
                        ],
                      },
                    },
                  },
                },
              },
            },
          },
          401: unauthorizedResponse,
          403: forbiddenResponse,
          500: serverErrorResponse,
        },
      },
      post: {
        tags: ["Usuarios"],
        summary: "Crear un usuario",
        description:
          "Crea un vendedor (`sales`) o un administrador (`admin`). La contraseña se guarda cifrada con bcrypt. " +
          "Solo administradores.",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password", "role"],
                properties: {
                  email: { type: "string", format: "email", maxLength: 254 },
                  password: {
                    type: "string",
                    minLength: 12,
                    description: "Mínimo 12 caracteres, con al menos una letra y un número",
                  },
                  role: { type: "string", enum: ["sales", "admin"] },
                },
              },
              example: { email: "vendedor@empresa.test", password: "ContraseñaSegura123", role: "sales" },
            },
          },
        },
        responses: {
          201: userResponse("Usuario creado"),
          400: validationResponse,
          401: unauthorizedResponse,
          403: forbiddenResponse,
          409: errorResponse("Ya existe un usuario con ese email", "Ese dato ya existe."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/users/{id}": {
      patch: {
        tags: ["Usuarios"],
        summary: "Activar o desactivar un usuario",
        description:
          "Un usuario desactivado no puede entrar, y su sesión abierta deja de valer en la siguiente petición. " +
          "No te puedes desactivar a ti mismo. Solo administradores.",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Identificador del usuario",
            schema: { type: "integer", minimum: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["isActive"],
                properties: { isActive: { type: "boolean" } },
              },
              example: { isActive: false },
            },
          },
        },
        responses: {
          200: userResponse("Usuario actualizado"),
          400: {
            description: "Datos no válidos, o intento de desactivarte a ti mismo",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/ValidationError" },
                    { $ref: "#/components/schemas/ApiError" },
                  ],
                },
                example: { message: "No puedes desactivar tu propio usuario." },
              },
            },
          },
          401: unauthorizedResponse,
          403: forbiddenResponse,
          404: errorResponse("No existe un usuario con ese id", "Usuario no encontrado."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/scan/{domain}": {
      get: {
        tags: ["Escaneo"],
        summary: "Datos de una empresa",
        description: "Lee la empresa en la base de datos de Data Science: identidad, tamaño y señales de DNS.",
        security: [{ cookieAuth: [] }],
        parameters: [domainParam],
        responses: {
          200: {
            description: "Datos de la empresa",
            content: { "application/json": { schema: { type: "object", properties: { company: { $ref: "#/components/schemas/Company" } } } } },
          },
          400: errorResponse("El dominio no tiene un formato válido", "El dominio no tiene un formato válido."),
          401: unauthorizedResponse,
          404: errorResponse("El dominio no está en los datos de Data Science", "No tenemos datos de este dominio."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/scan/{domain}/prediction": {
      get: {
        tags: ["Escaneo"],
        summary: "Puntuación, productos y estado del lead",
        description:
          "Prepara los 26 campos que pide el modelo de Data Science y llama a su API (POST /predict). " +
          "La puntuación va de 0 a 100 (más alta = llamar antes). Es `null` si no se pudo leer el DNS de la empresa. " +
          "La primera llamada del día puede tardar hasta un minuto (Render despierta la API).",
        security: [{ cookieAuth: [] }],
        parameters: [domainParam],
        responses: {
          200: {
            description: "Resultado del análisis",
            content: {
              "application/json": {
                example: {
                  domain: "gruporivas.es",
                  score: 47,
                  compatibleM365: true,
                  products: [
                    { name: "Email Security", score: 76, reason: "Sin protección de correo detectada", estimated: false },
                  ],
                  lead: null,
                  activeLeads: 2,
                  maxActiveLeads: 20,
                },
              },
            },
          },
          400: errorResponse("El dominio no tiene un formato válido", "El dominio no tiene un formato válido."),
          401: unauthorizedResponse,
          404: errorResponse("El dominio no está en los datos de Data Science", "No tenemos datos de este dominio."),
          429: errorResponse(
            "Más de 30 análisis por minuto del mismo usuario",
            "Has hecho demasiados análisis seguidos. Espera un minuto y vuelve a probar.",
          ),
          503: errorResponse(
            "La API de Data Science no responde o rechaza la petición",
            "El análisis no está disponible ahora mismo. Inténtalo en unos minutos.",
          ),
          500: serverErrorResponse,
        },
      },
    },
    "/api/leads": {
      get: {
        tags: ["Leads"],
        summary: "Lista de leads con filtros",
        description:
          "Todos los vendedores ven todos los leads. Ordenados por puntuación (mayor primero), 20 por página.",
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: "q", in: "query", schema: { type: "string" }, description: "Busca en el dominio o el nombre" },
          { name: "mine", in: "query", schema: { type: "boolean" }, description: "Solo mis leads" },
          ...filterParams,
          { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
        ],
        responses: {
          200: {
            description: "Página de leads",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    leads: { type: "array", items: { $ref: "#/components/schemas/LeadRow" } },
                    page: { type: "integer" },
                    totalPages: { type: "integer" },
                    total: { type: "integer" },
                    activeLeads: { type: "integer" },
                    maxActiveLeads: { type: "integer" },
                  },
                },
              },
            },
          },
          400: validationResponse,
          401: unauthorizedResponse,
          500: serverErrorResponse,
        },
      },
      post: {
        tags: ["Leads"],
        summary: "Guardar una empresa como lead",
        description:
          "El responsable es el usuario de la sesión. La puntuación la vuelve a pedir el servidor al modelo. " +
          "409 si ya es tuya, si es de otro vendedor o si has llegado al máximo de leads activos.",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { example: { domain: "gruporivas.es" } } },
        },
        responses: {
          201: leadResponse("Lead guardado"),
          400: validationResponse,
          401: unauthorizedResponse,
          404: errorResponse("El dominio no está en los datos de Data Science", "No tenemos datos de este dominio."),
          409: errorResponse("Ya tiene responsable o has llegado al límite", "Este lead pertenece a vendedor2@empresa.test."),
          429: errorResponse(
            "Más de 30 análisis por minuto del mismo usuario",
            "Has hecho demasiados análisis seguidos. Espera un minuto y vuelve a probar.",
          ),
          503: errorResponse("La API de Data Science no responde", "El análisis no está disponible ahora mismo. Inténtalo en unos minutos."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/leads/{id}/status": {
      patch: {
        tags: ["Leads"],
        summary: "Cambiar el estado de un lead",
        description: "Solo el responsable o un administrador. Vendido y descartado cierran el lead y liberan un hueco del límite.",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: { "application/json": { example: { status: "contactado" } } },
        },
        responses: {
          200: leadResponse("Estado cambiado"),
          400: validationResponse,
          401: unauthorizedResponse,
          403: errorResponse("El lead es de otro vendedor", "Solo el responsable del lead puede cambiar su estado."),
          404: errorResponse("No existe ese lead", "Lead no encontrado."),
          409: errorResponse("Reactivarlo superaría el límite", "Has llegado al máximo de 20 leads activos. Cierra alguno (vendido o descartado) para poder guardar más."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/leads/{id}/claim": {
      post: {
        tags: ["Leads"],
        summary: "Asignarse un lead cerrado (vendido o descartado)",
        description: "Pasa a ser tuyo, en estado pendiente y con la puntuación recalculada.",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: {
          200: leadResponse("Lead asignado (incluye previousScore)"),
          400: validationResponse,
          401: unauthorizedResponse,
          404: errorResponse("No existe ese lead", "Lead no encontrado."),
          409: errorResponse("Sigue activo, otro se lo asignó antes o has llegado al límite", "Este lead sigue activo: no se puede asignar."),
          429: errorResponse(
            "Más de 30 análisis por minuto del mismo usuario",
            "Has hecho demasiados análisis seguidos. Espera un minuto y vuelve a probar.",
          ),
          503: errorResponse("La API de Data Science no responde", "El análisis no está disponible ahora mismo. Inténtalo en unos minutos."),
          500: serverErrorResponse,
        },
      },
    },
    "/api/map/heat": {
      get: {
        tags: ["Mapa"],
        summary: "Mapa de calor",
        description: "Cuántas empresas cumplen los filtros en cada hexágono. hex.size y hex.lonScale sirven para dibujar los hexágonos.",
        security: [{ cookieAuth: [] }],
        parameters: filterParams,
        responses: {
          200: {
            description: "Zonas con su total",
            content: {
              "application/json": {
                example: { zones: [{ key: "5,92", lat: 41.4, lon: 2.04, total: 295 }], hex: { size: 0.3, lonScale: 0.766 } },
              },
            },
          },
          400: validationResponse,
          401: unauthorizedResponse,
          500: serverErrorResponse,
        },
      },
    },
    "/api/map/leads": {
      get: {
        tags: ["Mapa"],
        summary: "Leads sobre el mapa",
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: "Puntos con coordenadas",
            content: {
              "application/json": {
                example: {
                  leads: [{ domain: "gruporivas.es", lat: 38.64, lon: -0.87, mine: true, status: "pendiente", zone: "1,86" }],
                },
              },
            },
          },
          401: unauthorizedResponse,
          500: serverErrorResponse,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      // La sesión viaja en una cookie que pone el login: Swagger no necesita que pegues nada
      cookieAuth: { type: "apiKey", in: "cookie", name: "token" },
    },
    schemas: {
      User: {
        type: "object",
        properties: {
          id: { type: "integer", example: 2 },
          email: { type: "string", example: "vendedor@empresa.test" },
          role: { type: "string", enum: ["sales", "admin"], example: "sales" },
          isActive: { type: "boolean", example: true },
        },
      },
      Company: {
        type: "object",
        example: {
          domain: "gruporivas.es",
          name: "Grupo Rivas S.A.T.",
          sector: "Resto de servicios",
          ccaa: "Comunitat Valenciana",
          province: "Alacant/Alicante",
          town: "Villena",
          employees: 250,
          revenue: 32958000,
          revenuePerEmployee: 131832,
          nis2: false,
          mailProvider: "M365",
          securityProvider: "Ninguno",
          mxMicrosoft: true,
          spfMicrosoft: true,
          autodiscoverMicrosoft: true,
          spfPolicy: "-all",
          dmarcPolicy: "none",
          mxRecords: 1,
        },
      },
      Lead: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          domain: { type: "string", example: "gruporivas.es" },
          userId: { type: "integer", example: 2 },
          ownerEmail: { type: "string", example: "vendedor@empresa.test" },
          score: { type: "integer", nullable: true, example: 47 },
          status: { type: "string", enum: ["pendiente", "contactado", "vendido", "descartado"] },
          mine: { type: "boolean" },
        },
      },
      LeadRow: {
        type: "object",
        example: {
          id: 1,
          domain: "gruporivas.es",
          name: "Grupo Rivas S.A.T.",
          sector: "Resto de servicios",
          ccaa: "Comunitat Valenciana",
          employees: 250,
          score: 47,
          status: "pendiente",
          ownerEmail: "vendedor@empresa.test",
          mine: true,
        },
      },
      ApiError: {
        type: "object",
        properties: { message: { type: "string" } },
      },
      ValidationError: {
        type: "object",
        properties: {
          errors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "email" },
                message: { type: "string", example: "El email no tiene un formato válido." },
              },
            },
          },
        },
      },
    },
  },
};
