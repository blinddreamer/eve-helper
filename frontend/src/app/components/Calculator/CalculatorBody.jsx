import React, { useState, useEffect } from "react";
import Calculator from "./Calculator.jsx";
import GetForm from "./CalculatorForm.jsx";
import AdvancedModeToggle from "../AdvancedModeToggle.jsx";
import { publicApi } from "../../utils/axios";

function CalculatorBody(props) {
  const [errorMessage, setErrorMessage] = useState("");
  const [initialBlueprint, setInitialBlueprint] = useState({});
  const [materialsList, setMaterialsList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [formDataPart, setFormDataPart] = useState({});
  const [formDataReaction, setFormDataReaction] = useState({});
  const [optionsBp, setOptionsBp] = useState([]);
  const [optionsSys, setOptionsSys] = useState([]);
  const [stations, setStations] = useState([]);
  const [requestId, setRequestId] = useState({});
  const [checkedItems, setCheckedItems] = useState({});
  const [bpDetails, setBpDetails] = useState([]);

  useEffect(() => {
    // The form is unusable without this data, so surface a failure instead of an empty form
    Promise.all([
      publicApi.get("stations").then((r) => setStations(r.data)),
      publicApi.get("systems").then((r) => setOptionsSys(r.data.map((sys) => sys.systemName))),
      publicApi.get("blueprints").then((r) => {
        setOptionsBp(r.data.blueprints.map((bp) => bp.blueprint));
        setBpDetails(r.data.blueprints);
      }),
    ]).catch((error) => {
      console.error("Failed to load calculator data:", error);
      setErrorMessage("Could not load calculator data. Please refresh the page or try again later.");
    });
  }, []);

  async function submitForm(formData) {
    setCheckedItems({});
    setIsLoading(true);
    try {
      const { data } = await publicApi.post("type", { ...formData, init: true });
      setErrorMessage("");
      setMaterialsList(data.blueprintResult);
      setInitialBlueprint(data.blueprintResult[0]);
      setRequestId(data.id);
    } catch (error) {
      console.error("Error:", error.message);
      setErrorMessage(`Couldn't calculate "${formData.blueprintName}". Check the blueprint name and try again.`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="container tool-layout">
      {/* form beside the results from lg up; stacked (form first) on smaller screens */}
      <aside className="tool-panel">
        <AdvancedModeToggle setAdvancedMode={props.setAdvancedMode} advancedMode={props.advancedMode} />
        <GetForm
          onSubmit={submitForm}
          isLoading={isLoading}
          optionsBp={optionsBp}
          optionsSys={optionsSys}
          advancedMode={props.advancedMode}
          setFormDataPart={setFormDataPart}
          setFormDataReaction={setFormDataReaction}
          stations={stations}
          bpDetails={bpDetails}
        />
      </aside>
      <div className="tool-output">
        <Calculator
          materialsList={materialsList}
          setMaterialsList={setMaterialsList}
          errorMessage={errorMessage}
          initialBlueprint={initialBlueprint}
          setInitialBlueprint={setInitialBlueprint}
          advancedMode={props.advancedMode}
          setAdvancedMode={props.setAdvancedMode}
          formDataPart={formDataPart}
          formDataReaction={formDataReaction}
          requestId={requestId}
          checkedItems={checkedItems}
          setCheckedItems={setCheckedItems}
        />
      </div>
    </div>
  );
}

export default CalculatorBody;
