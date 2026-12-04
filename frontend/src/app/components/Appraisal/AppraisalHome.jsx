"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import AppraisalForm from "./AppraisalForm";
import AppraisalResult from "./AppraisalResult";
import AppraisalText from "./AppraisalText";
import Animated from "../Animated";
import { publicApi } from "../../utils/axios";
import { parseAppraisal } from "../../utils/parseAppraisal.mjs";

// initialAppraisal: already fetched by the /appraisal/[uuid] server page, so the browser doesn't fetch it again
function AppraisalHome({ initialAppraisal }) {
  const [isLoading, setIsLoading] = useState(false);
  const [system, setSystem] = useState("");
  const [optionsSys, setOptionsSys] = useState([]);
  const [loadedApp, setLoadedApp] = useState(false);
  const [stations, setStations] = useState([]);
  const [appraisal, setAppraisal] = useState({});
  const [errorMessage, setErrorMessage] = useState(null);
  const [pricePercentage, setPricePercentage] = useState(100);
  const [transactionType, setTransactionType] = useState("BUY");
  const [market, setMarket] = useState("10000002_60003760");
  const [appraisalData, setAppraisalData]= useState("");
  const [comment, setComment] = useState("");
  const [reprocessData, setReprocessData] = useState(null);
  const [compressData, setCompressData] = useState(null);
  const [reprocessLoading, setReprocessLoading] = useState(false);
  const [compressLoading, setCompressLoading] = useState(false);
  const router = useRouter();
  const { uuid } = useParams();

  // Load stored values when the component mounts (a shared appraisal overrides them below)
  useEffect(() => {
    setMarket(localStorage.getItem("marketRegion") || market);
    setPricePercentage(parseFloat(localStorage.getItem("pricePercentage")) || pricePercentage);
    setTransactionType(localStorage.getItem("transactionType") || transactionType);
    setComment(localStorage.getItem("appraisalComment") || comment);
    setSystem(localStorage.getItem("system") || system);
    
  }, []);

  // Fetch appraisal data if uuid exists
  useEffect(() => {
    if (!uuid || loadedApp) return;
    const showAppraisal = (data) => {
      setAppraisal(data);
      setMarket(data.market);
      setPricePercentage(data.pricePercentage);
      setComment(data.comment);
      setTransactionType(data.transactionType);
      setAppraisalData(data.appraisalResult.appraisals.filter(app => app != null).map(app=> app.item + "  " + app.quantity).join("\n"));
      setLoadedApp(true);
      setIsLoading(false);
    };
    if (initialAppraisal) {
      showAppraisal(initialAppraisal);
      return;
    }
    const fetchAppraisal = async () => {
      try {
        const response = await publicApi.get(`appraisal/${uuid}`);
        if (response.status === 200) showAppraisal(response.data);
      } catch (error) {
        console.error("Error fetching appraisal:", error);
        setErrorMessage("Could not load appraisal — it may have expired or the server is unavailable.");
        setIsLoading(false);
      }
    };

    fetchAppraisal();
  }, [uuid, loadedApp, initialAppraisal]);

  // Fetch stations & systems once
  useEffect(() => {
    publicApi.get("stations")
      .then((r) => setStations(r.data))
      .catch((error) => console.error("Error fetching stations:", error));
    publicApi.get("systems")
      .then((r) => setOptionsSys(r.data.map((sys) => sys.systemName)))
      .catch((error) => console.error("Error fetching systems:", error));
  }, []);

  function updateStorageOnSubmit() {
    localStorage.setItem("marketRegion", market);
    localStorage.setItem("pricePercentage", pricePercentage);
    localStorage.setItem("transactionType", transactionType);
    localStorage.setItem("appraisalComment", comment);
    localStorage.setItem("system", system);
  }

  async function loadReprocess(efficiency = 0.875) {
    if (!uuid) return;
    setReprocessLoading(true);
    try {
      const { data } = await publicApi.get(`appraisal/${uuid}/reprocess?efficiency=${efficiency}`);
      setReprocessData(data);
    } catch (e) {
      console.error("Reprocess fetch failed", e);
    } finally {
      setReprocessLoading(false);
    }
  }

  async function loadCompress() {
    if (!uuid) return;
    setCompressLoading(true);
    try {
      const { data } = await publicApi.get(`appraisal/${uuid}/compress`);
      setCompressData(data);
    } catch (e) {
      console.error("Compress fetch failed", e);
    } finally {
      setCompressLoading(false);
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch (error) {
      console.error("Copy failed", error);
    }
  };

  async function calculateAppraisal() {
    setErrorMessage(null);
    updateStorageOnSubmit();
    try {
      setIsLoading(true);
      const items = parseAppraisal(appraisalData);

      if (items.length === 0) throw new Error("No valid items found.");
      if (!market) throw new Error("Market region is required.");

      const { data } = await publicApi.post(`appraisal`, {
        appraisalRequestEntityList: items,
        regionId: market,
        pricePercentage,
        comment,
        transactionType,
        system,
      });
      router.push(`/appraisal/${data}`);
    } catch (error) {
      // the backend explains 4xx errors (empty list, too many lines, rate limit) in ErrorResponse.message
      const serverMessage = error.response?.data?.message;
      setErrorMessage(serverMessage || (error.response ? "The appraisal couldn't be created. Try again in a moment." : error.message));
      setIsLoading(false);
    }
  }

  return (
    <>
  
      <div className="container appraisal">
        <Animated>
          <AppraisalForm
            stations={stations}
            errorMessage={errorMessage}
            pricePercentage={pricePercentage}
            setPricePercentage={setPricePercentage}
            transactionType={transactionType}
            setTransactionType={setTransactionType}
            market={market}
            setMarket={setMarket}
            setSystem={setSystem}
            system={system}
            optionsSys={optionsSys}
          />

          {appraisal.appraisalResult && (
            <AppraisalResult
              appraisal={appraisal}
              uuid={uuid}
              handleCopy={handleCopy}
              pricePercentage={pricePercentage}
              reprocessData={reprocessData}
              reprocessLoading={reprocessLoading}
              loadReprocess={loadReprocess}
              compressData={compressData}
              compressLoading={compressLoading}
              loadCompress={loadCompress}
            />
          )}

          <AppraisalText calculateAppraisal={calculateAppraisal} isLoading={isLoading} comment={comment} appraisalData={appraisalData} setAppraisalData={setAppraisalData} setComment={setComment} />
        </Animated>
      </div>
    </>
  );
}

export default AppraisalHome;
