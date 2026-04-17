import { Router, type IRouter } from "express";
import healthRouter from "./health";
import plansRouter from "./plans";
import queuesRouter from "./queues";
import agentsRouter from "./agents";
import shrinkageRouter from "./shrinkage";
import forecastRouter from "./forecast";
import scenariosRouter from "./scenarios";
import staffingRouter from "./staffing";
import rostersRouter from "./rosters";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(plansRouter);
router.use(queuesRouter);
router.use(agentsRouter);
router.use(shrinkageRouter);
router.use(forecastRouter);
router.use(scenariosRouter);
router.use(staffingRouter);
router.use(rostersRouter);
router.use(dashboardRouter);

export default router;
