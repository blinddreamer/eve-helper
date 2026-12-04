"use client"
import Form from "react-bootstrap/Form";
import { Typeahead } from "react-bootstrap-typeahead";
import { useState, useRef } from "react";

function ShortForm(props) {
  const [fields, setFields] = useState({ blueprintMe: "", building: "", buildingRig: "", facilityTax: "", system: null });
  const typeaheadRef = useRef(null);
  const componentId = props.reaction ? "reaction" : "part";

  // pass the new values straight up: reading state here would send the previous value
  function update(name, value) {
    const next = { ...fields, [name]: value };
    setFields(next);
    if (props.reaction) {
      const { blueprintMe, ...reaction } = next; // reactions have no ME
      props.setFormDataReaction(reaction);
    } else {
      props.setFormDataPart(next);
    }
  }
  const field = (name) => ({ value: fields[name], onChange: (e) => update(name, e.target.value) });

  const title = props.reaction ? "Reaction structure" : "Component structure";
  const hint  = props.reaction
    ? "Structure used for reactions (Tatara / Athanor)"
    : "Structure used for component manufacturing";

  return (
    <div className="calc-subform">
      <div className="calc-subform-title">{title}</div>
      <p className="text-muted mb-2" style={{ fontSize: "0.72rem" }}>{hint}</p>

      <Form className="calc-form">
        {!props.reaction && (
          <Form.Group className="calc-form-group" controlId={`me_${componentId}`}>
            <Form.Label>Blueprint ME %</Form.Label>
            <Form.Control
              type="number"
              min={0}
              placeholder="0"
              {...field("blueprintMe")}
            />
          </Form.Group>
        )}

        <div className="calc-form-row">
          <Form.Group className="calc-form-group" controlId={`build_${componentId}`}>
            <Form.Label>Structure</Form.Label>
            <Form.Select {...field("building")}>
              <option value="" hidden>— select —</option>
              <option value="0">None</option>
              {!props.reaction && <option value="1">Raitaru</option>}
              {!props.reaction && <option value="2">Azbel</option>}
              {!props.reaction && <option value="3">Sotiyo</option>}
              {props.reaction  && <option value="4">Athanor</option>}
              {props.reaction  && <option value="5">Tatara</option>}
            </Form.Select>
          </Form.Group>
          <Form.Group className="calc-form-group" controlId={"rig_" + componentId}>
            <Form.Label>Rig</Form.Label>
            <Form.Select {...field("buildingRig")}>
              <option value="" hidden>— select —</option>
              <option value="0">None</option>
              <option value="1">T1</option>
              <option value="2">T2</option>
            </Form.Select>
          </Form.Group>
        </div>

        <Form.Group className="calc-form-group" controlId={`system_input_${componentId}`}>
          <Form.Label>System</Form.Label>
          <Typeahead
            ref={typeaheadRef}
            id={`system_${componentId}`}
            inputProps={{ id: `system_input_${componentId}` }}
            minLength={2}
            onChange={(selected) => update("system", selected[0] ?? null)}
            options={props.optionsSys}
            placeholder="Search system…"
          />
        </Form.Group>

        <Form.Group className="calc-form-group" controlId={"ft_" + componentId}>
          <Form.Label>Facility tax %</Form.Label>
          <Form.Control
            type="number"
            min={0}
            step="0.1"
            placeholder="0.0"
            {...field("facilityTax")}
          />
        </Form.Group>
      </Form>
    </div>
  );
}

export default ShortForm;
