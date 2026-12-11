# Arquitectura por capas

> **Regla obligatoria.** No se rompe para ganar velocidad. Si una tarea la contradice, se para y se pregunta.

- Por módulo: `routes → controller → service → repository`. Los controladores no contienen lógica de negocio; los repositorios son los únicos que tocan la base de datos.
- El navegador **solo habla con nuestra API**. La API de Data **solo se llama desde el backend**, con su clave en variable de entorno.
- Los resultados de Data se **persisten**. La app debe seguir mostrando datos si la API de Data falla.
