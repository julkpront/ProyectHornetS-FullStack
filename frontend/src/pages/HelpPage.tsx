import { usePageTitle } from "../hooks/usePageTitle.ts";

// Pantalla de ayuda: texto fijo, sin llamadas a la API.
// La guía y las preguntas frecuentes van escritas aquí mismo.

// Los 4 pasos de trabajo del vendedor
const steps = [
  { title: "Escanea", text: "Escribe el dominio de la empresa." },
  { title: "Revisa", text: "Mira quién es y cómo tiene el correo." },
  { title: "Decide", text: "Puntuación, qué ofrecer y qué preguntar." },
  { title: "Trabaja el lead", text: "Guárdalo y cambia su estado." },
];

// Preguntas frecuentes. La primera se muestra abierta.
const faqs = [
  {
    question: "¿Qué significa la puntuación?",
    answer:
      "Va de 0 a 100 y la calcula el modelo de Data Science. Cuanto más alta, antes conviene llamar. No es la probabilidad de compra.",
  },
  {
    question: "¿Por qué no puedo guardar una empresa?",
    answer:
      "Cada empresa solo puede tener un dueño: si ya es lead de otro vendedor, no puedes guardarla. Tampoco puedes si ya está en tus leads, si has llegado al máximo de leads activos o si no tenemos datos de ese dominio.",
  },
  {
    question: "¿Por qué tengo un límite de 20 leads?",
    answer:
      "Para repartir el trabajo: así nadie acapara empresas que no va a poder atender. Solo cuentan los leads Pendientes y Contactados; los Finalizados no ocupan hueco.",
  },
  {
    question: "¿Por qué la puntuación es 0?",
    answer:
      "Su correo es de Google u otro proveedor. Los productos de Hornetsecurity se integran con Microsoft 365, así que no es una buena oportunidad.",
  },
  {
    question: "¿Qué significa «Desconocido»?",
    answer:
      "Que su correo lo protege un competidor que no sabemos identificar. Pregúntalo en la llamada.",
  },
  {
    question: "¿Qué hago cuando termino con un lead?",
    answer:
      "Márcalo como Finalizado, tanto si vendiste algo como si lo descartas. Liberas un hueco y otro vendedor podrá asignárselo; su puntuación se recalculará.",
  },
];

export default function HelpPage() {
  usePageTitle("Ayuda");

  return (
    <section className="page help">
      <h1>Ayuda</h1>

      <h2>Cómo funciona, en 4 pasos</h2>
      <ol className="help-steps">
        {steps.map((step, index) => (
          <li key={step.title} className="help-steps__item card">
            <span className="help-steps__number" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <p className="help-steps__title">{step.title}</p>
              <p className="help-steps__text">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2>Preguntas frecuentes</h2>
      {/* <details> abre y cierra sin estado de React y es accesible con teclado */}
      <div className="help-faq">
        {faqs.map((faq, index) => (
          <details key={faq.question} className="help-faq__item" open={index === 0}>
            <summary className="help-faq__question">{faq.question}</summary>
            <p className="help-faq__answer">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
