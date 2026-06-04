import { Router } from "express";
import { productController } from "./product.controller";
import { upload } from "../../../middlewares/upload";

const router = Router();

router.get("/summary", productController.summary);
router.get("/low-stock", productController.lowStock);

router.get("/", productController.list);
router.get("/:id", productController.get);
router.post("/", productController.create);
router.put("/:id", productController.update);
router.delete("/:id", productController.remove);

router.post(
  "/:id/images",
  upload.array("images", 6),
  productController.uploadImages
);
router.delete("/:id/images/:imageId", productController.removeImage);

export { router as productRouter };
