// 옆으로 넘기며 고르는 디자인 목록
export default function Picker({ label, options, value, onChange, render }) {
  return (
    <fieldset className="picker">
      <legend>{label}</legend>
      <div className="picker-row">
        {options.map((o) => (
          <label key={o.id} className="pick">
            <input type="radio" name={label} value={o.id} checked={o.id === value} onChange={() => onChange(o.id)} />
            <span className="pick-art">{render(o)}</span>
            <span className="pick-name">{o.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
