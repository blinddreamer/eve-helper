import { Form, Button, Spinner } from "react-bootstrap";
import "react-bootstrap-typeahead/css/Typeahead.css";
import "react-bootstrap-typeahead/css/Typeahead.bs5.css";
import { Typeahead } from "react-bootstrap-typeahead";
import React, { useState } from "react";
import ShortForm from "./ShortForm";

// notFor: the activity a structure can't run (1 = manufacturing, 11 = reactions)
const STRUCTURES = [
  { value: "1", name: "Raitaru", notFor: 11 },
  { value: "2", name: "Azbel",   notFor: 11 },
  { value: "3", name: "Sotiyo",  notFor: 11 },
  { value: "4", name: "Athanor", notFor: 1 },
  { value: "5", name: "Tatara",  notFor: 1 },
];

function structuresFor(bpDetails, blueprint) {
  if (!blueprint) return STRUCTURES;
  const activities = bpDetails.filter((bp) => bp.blueprint === blueprint).map((bp) => bp.activity);
  return STRUCTURES.filter((s) => activities.some((a) => a !== s.notFor));
}

function CalculatorForm(props) {
  const [system, setSystem] = useState("");
  const [blueprint, setBlueprint] = useState("");
  const [fields, setFields] = useState({
    runs: "", blueprintMe: "", building: "0", buildingRig: "0", facilityTax: "", count: "",
    regionId: "10000002_60003760",
  });
  const field = (name) => ({
    value: fields[name],
    onChange: (e) => setFields((f) => ({ ...f, [name]: e.target.value })),
  });
  const structures = structuresFor(props.bpDetails, blueprint);

  function selectBlueprint(selected) {
    const next = selected[0];
    setBlueprint(next);
    // a structure picked for the previous blueprint may not run this one (e.g. Tatara for a ship)
    const allowed = structuresFor(props.bpDetails, next);
    setFields((f) => (allowed.some((s) => s.value === f.building) ? f : { ...f, building: "0" }));
  }

  function sendData() {
    if (!blueprint) return;
    props.onSubmit({ ...fields, blueprintName: blueprint, system });
  }

  return (
    <>
      <Form className="calc-form">

        {/* Blueprint */}
        <Form.Group className="calc-form-group" controlId="blueprintName">
          <Form.Label>Blueprint</Form.Label>
          <Typeahead
            minLength={2}
            clearButton
            onChange={selectBlueprint}
            id="blueprint-typeahead"
            inputProps={{ id: "blueprintName" }}
            options={props.optionsBp}
            placeholder="Search blueprint…"
          />
        </Form.Group>

        {/* Runs + ME side by side */}
        <div className="calc-form-row">
          <Form.Group className="calc-form-group" controlId="quantity">
            <Form.Label>Runs</Form.Label>
            <Form.Control type="number" min={1} placeholder="1" {...field("runs")} />
          </Form.Group>
          <Form.Group className="calc-form-group" controlId="blueprintMe">
            <Form.Label>Blueprint ME %</Form.Label>
            <Form.Control type="number" min={0} max={10} placeholder="0" {...field("blueprintMe")} />
          </Form.Group>
        </div>

        {/* Structure + Rig side by side */}
        <div className="calc-form-row">
          <Form.Group className="calc-form-group" controlId="building">
            <Form.Label>Structure</Form.Label>
            <Form.Select {...field("building")}>
              <option value="0">— select —</option>
              {structures.map((s) => <option key={s.value} value={s.value}>{s.name}</option>)}
            </Form.Select>
          </Form.Group>
          <Form.Group className="calc-form-group" controlId="buildingRig">
            <Form.Label>Structure rig</Form.Label>
            <Form.Select {...field("buildingRig")}>
              <option value="0">— none —</option>
              <option value="1">T1</option>
              <option value="2">T2</option>
            </Form.Select>
          </Form.Group>
        </div>

        {/* System */}
        <Form.Group className="calc-form-group" controlId="systemName">
          <Form.Label>System</Form.Label>
          <Typeahead
            clearButton
            minLength={2}
            onChange={(selected) => setSystem(selected[0])}
            id="system-typeahead"
            inputProps={{ id: "systemName" }}
            options={props.optionsSys}
            placeholder="Search system…"
          />
        </Form.Group>

        {/* Facility Tax + Job Count side by side */}
        <div className="calc-form-row">
          <Form.Group className="calc-form-group" controlId="facility">
            <Form.Label>Facility tax %</Form.Label>
            <Form.Control type="number" min={0} step="0.1" placeholder="0.0" {...field("facilityTax")} />
          </Form.Group>
          <Form.Group className="calc-form-group" controlId="blueprintCount">
            <Form.Label>Job count</Form.Label>
            <Form.Control type="number" min={1} placeholder="1" {...field("count")} />
          </Form.Group>
        </div>

        {/* Market Region */}
        <Form.Group className="calc-form-group" controlId="marketRegion">
          <Form.Label>Buy materials from</Form.Label>
          <Form.Select {...field("regionId")}>
            {props.stations.map((station, index) => (
              <option
                key={index}
                value={station.regionId + "_" + station.stationId}
              >
                {station.regionName + " — " + station.stationName}
              </option>
            ))}
          </Form.Select>
        </Form.Group>

      </Form>

      {/* Advanced sub-forms */}
      {props.advancedMode &&
        blueprint != null &&
        props.bpDetails.filter((bp) => bp.blueprint === blueprint).some((bp) => bp.complexity === 3) && (
          <ShortForm
            reaction={false}
            setFormDataPart={props.setFormDataPart}
            setFormDataReaction={props.setFormDataReaction}
            optionsSys={props.optionsSys}
            advancedMode={props.advancedMode}
          />
        )}
      {props.advancedMode &&
        blueprint != null &&
        props.bpDetails.filter((bp) => bp.blueprint === blueprint).some((bp) => bp.complexity >= 2) && (
          <ShortForm
            reaction={true}
            setFormDataPart={props.setFormDataPart}
            setFormDataReaction={props.setFormDataReaction}
            optionsSys={props.optionsSys}
            advancedMode={props.advancedMode}
          />
        )}

      <Button className="w-100 mt-3" variant="primary" onClick={sendData} disabled={props.isLoading}>
        {props.isLoading ? (
          <>
            <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" />{" "}
            Calculating…
          </>
        ) : (
          "Calculate"
        )}
      </Button>
    </>
  );
}

export default CalculatorForm;
