"use client";
import Form from "react-bootstrap/Form";

function PiForm(props) {
  const numberInput = (name, label, value, setValue, placeholder) => (
    <Form.Group className="calc-form-group" controlId={name}>
      <Form.Label>{label}</Form.Label>
      <Form.Control
        type="number"
        min={1}
        name={name}
        placeholder={placeholder}
        value={value || ""}
        onChange={(e) => setValue(Number(e.target.value))}
      />
    </Form.Group>
  );

  return (
    <div>
      <Form className="calc-form">
        <Form.Group className="calc-form-group" controlId="end-material">
          <Form.Label>End product</Form.Label>
          <Form.Select
            aria-label="Select PI Material"
            onChange={(e) => props.setSelectedItem(e.target.value)}
            value={props.selectedItem || ""}
          >
            <option value="">Choose a commodity…</option>
            {props.piList
              .filter((pi) => pi.type > 1)
              .map((pi) => (
                <option key={pi.id} value={pi.name}>
                  {pi.name}
                </option>
              ))}
          </Form.Select>
        </Form.Group>
        {numberInput("volume", "Units", props.volume, props.setVolume, "Enter volume")}
        {numberInput("basicFactory", "Basic factories", props.basicFactory, props.setBasicFactory, "Number of basic factories")}
        {numberInput("advancedFactory", "Advanced factories", props.advancedFactory, props.setAdvancedFactory, "Number of advanced factories")}
        {numberInput("specialFactory", "High-tech factories", props.specialFactory, props.setSpecialFactory, "Number of special factories")}
      </Form>
    </div>
  );
}
export default PiForm;
