import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chargilyRouter from "./chargily";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chargilyRouter);

export default router;
