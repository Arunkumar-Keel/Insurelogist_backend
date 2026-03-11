import { PolicyDates } from "../types/motor.types";
import moment from "moment";

 export function getPolicyDates(years: number, expiryDate?: string): PolicyDates {
    const startDate = expiryDate
      ? moment(expiryDate, "DD-MM-YYYY").add(1, "days")
      : moment();
    return {
      PolicyStartDate: startDate.format("DD/MM/YYYY"),
      PolicyEndDate: startDate.clone().add(years, "years").subtract(1, "days").format("DD/MM/YYYY"),
    };
  }