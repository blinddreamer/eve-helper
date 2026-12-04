import Form from "react-bootstrap/Form";

// Advanced mode adds separate structure settings for components and reactions
function AdvancedModeToggle({ advancedMode, setAdvancedMode }) {
  return (
    <Form.Check
      type="switch"
      id="advmode"
      className="calc-advanced-toggle"
      label="Advanced mode"
      checked={advancedMode}
      onChange={() => setAdvancedMode(!advancedMode)}
    />
  );
}

export default AdvancedModeToggle;
