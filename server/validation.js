import * as yup from "yup";
import { categories } from "./models.js";
const text = (max = 120) => yup.string().trim().required().max(max);
const number = () =>
  yup.number().required().min(0).max(Number.MAX_SAFE_INTEGER);
const date = () =>
  text(10).test("date", "Use a valid YYYY-MM-DD date", (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const parsed = new Date(value + "T00:00:00Z");
    return (
      !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === value
    );
  });
export const schemas = {
  login: yup
    .object({
      email: text(254).email(),
      password: yup.string().required().min(6).max(128),
    })
    .noUnknown(),
  products: yup
    .object({
      name: text(),
      category: text().oneOf(categories),
      supplier: text(),
      stock: number().integer(),
      price: number(),
    })
    .noUnknown(),
  suppliers: yup
    .object({
      name: text(),
      address: text(240),
      company: text(),
      deliveryDate: date(),
      amount: number(),
      status: text().oneOf(["Active", "Deactive"]),
    })
    .noUnknown(),
  customers: yup
    .object({
      name: text(),
      email: text(254).email(),
      address: text(240),
      phone: text(30)
        .matches(/^\+?[\d\s().-]+$/)
        .test("digits", "Use 7 to 15 phone digits", (value) => {
          const n = (value || "").replace(/\D/g, "").length;
          return n >= 7 && n <= 15;
        }),
      registerDate: date(),
    })
    .noUnknown(),
};
export function validate(schema) {
  return async (req, _res, next) => {
    try {
      req.validated = await schema.validate(req.body, {
        strict: true,
        abortEarly: false,
      });
      next();
    } catch (error) {
      next(error);
    }
  };
}
