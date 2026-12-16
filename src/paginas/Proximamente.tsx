export function Proximamente({ titulo, fase }: { titulo: string; fase: string }) {
  return (
    <section className="pagina">
      <h1>{titulo}</h1>
      <div className="tarjeta tenue">Esta sección llega en la fase {fase}.</div>
    </section>
  )
}
