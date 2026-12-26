export default function SectionHead({ kicker, title, action, id }) {
  return (
    <div className="section-head" id={id}>
      <div className="section-head-copy">
        {kicker ? <p className="section-kicker">{kicker}</p> : null}
        <h2>{title}</h2>
      </div>
      {action ? <div className="section-head-action">{action}</div> : null}
    </div>
  );
}
