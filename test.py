"""
Grad-CAM Visualization Script using EfficientNet-B0 (PyTorch + torchcam)
=========================================================================
Requirements:
    pip install torch torchvision torchcam opencv-python matplotlib Pillow

Usage:
    python test.py --image path/to/your/image.jpg
"""

# ─────────────────────────────────────────────
# Standard library & third-party imports
# ─────────────────────────────────────────────
import argparse
import sys

import cv2
import matplotlib.pyplot as plt
import matplotlib.colors as mcolors
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from torchvision import models, transforms
from torchcam.methods import GradCAM
from torchcam.utils import overlay_mask


# ─────────────────────────────────────────────
# Step 1 – Parse command-line arguments
# ─────────────────────────────────────────────
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run EfficientNet-B0 inference + Grad-CAM overlay."
    )
    parser.add_argument(
        "--image",
        type=str,
        required=True,
        help="Path to the input image file (JPEG / PNG).",
    )
    return parser.parse_args()


# ─────────────────────────────────────────────
# Step 2 – Load pretrained EfficientNet-B0
# ─────────────────────────────────────────────
def load_model(device: torch.device) -> torch.nn.Module:
    """
    Load EfficientNet-B0 pretrained on ImageNet from torchvision.
    Switch to evaluation mode so BatchNorm / Dropout behave correctly.
    """
    # weights=DEFAULT fetches the best available ImageNet checkpoint
    model = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)
    model.to(device)
    model.eval()
    print("[OK] Loaded pretrained EfficientNet-B0")
    return model


# ─────────────────────────────────────────────
# Step 3 – Load & preprocess the input image
# ─────────────────────────────────────────────
def load_image(image_path: str):
    """
    Open the image from disk and return:
        - original_rgb  : H×W×3 NumPy array (uint8, RGB) — used for display
        - tensor        : 1×3×224×224 PyTorch tensor — used for inference
    """
    # ImageNet normalisation constants
    MEAN = [0.485, 0.456, 0.406]
    STD  = [0.229, 0.224, 0.225]

    preprocess = transforms.Compose([
        transforms.Resize((224, 224)),          # Resize to EfficientNet input size
        transforms.ToTensor(),                  # H×W×C (uint8) -> C×H×W (float32 in [0,1])
        transforms.Normalize(MEAN, STD),        # Normalise with ImageNet statistics
    ])

    # Open with PIL (handles JPEG, PNG, WEBP, …)
    pil_img = Image.open(image_path).convert("RGB")

    # Keep an un-normalised copy for the overlay later
    original_rgb = np.array(pil_img.resize((224, 224)))   # shape: (224, 224, 3)

    # Add batch dimension: (3, 224, 224) -> (1, 3, 224, 224)
    tensor = preprocess(pil_img)
    assert isinstance(tensor, torch.Tensor)  # Satisfy type checker
    tensor = torch.unsqueeze(tensor, 0)

    print(f"[OK] Image loaded and preprocessed -> tensor shape: {tensor.shape}")
    return original_rgb, tensor


# ─────────────────────────────────────────────
# Step 4 – Run inference
# ─────────────────────────────────────────────
def run_inference(
    model: torch.nn.Module,
    tensor: torch.Tensor,
    device: torch.device,
):
    """
    Forward-pass the image through EfficientNet-B0.

    Returns
    -------
    logits  : raw output tensor  (1 × 1000)
    probs   : softmax probabilities
    top_idx : index of the top-1 predicted class
    """
    tensor = tensor.to(device)

    # Disable gradient computation for the forward pass
    # (GradCAM will re-enable it internally for the target layer)
    with torch.set_grad_enabled(True):
        logits = model(tensor)                  # shape: (1, 1000)

    probs   = F.softmax(logits, dim=1)          # convert logits -> probabilities
    top_idx = logits.argmax(dim=1).item()       # index with highest probability

    print(f"[OK] Inference complete  ->  top-1 class index: {top_idx}  "
          f"(confidence: {probs[0, top_idx].item():.4f})")
    return logits, probs, top_idx


# ─────────────────────────────────────────────
# Step 5 – Compute Grad-CAM heatmap
# ─────────────────────────────────────────────
def compute_gradcam(
    model: torch.nn.Module,
    tensor: torch.Tensor,
    device: torch.device,
    target_class: int,
) -> np.ndarray:
    """
    Use torchcam's GradCAM to compute a class-discriminative heatmap.

    EfficientNet-B0's last convolutional block is 'features.8'.
    """
    tensor = tensor.to(device)

    # In torchcam 0.3.1, the method is 'clear_hooks' and context manager is unsupported.
    cam_extractor = GradCAM(model, target_layer="features.8")
    
    # Re-run the forward pass (required for hooks to capture activations)
    logits = model(tensor)

    # Extract CAM for the target class
    cam_list = cam_extractor(target_class, logits)
    cam_tensor = cam_list[0]                        # Tensor(1, H, W)

    # -- Normalise the heatmap to [0, 1] --
    cam_np = cam_tensor.squeeze().cpu().detach().numpy()
    cam_np = (cam_np - cam_np.min()) / (cam_np.max() - cam_np.min() + 1e-8)

    # -- Resize to 224x224 to match the display image --
    heatmap_np = cv2.resize(cam_np, (224, 224))

    # Correct cleanup method for torchcam 0.3.1
    cam_extractor.clear_hooks()

    print(f"[OK] Grad-CAM heatmap computed -> shape: {heatmap_np.shape}")
    return heatmap_np


# ─────────────────────────────────────────────
# Step 6 – Overlay heatmap on the original image
# ─────────────────────────────────────────────
def overlay_heatmap(
    original_rgb: np.ndarray,
    heatmap: np.ndarray,
    alpha: float = 0.5,
) -> np.ndarray:
    """
    Apply a JET colour-map to the Grad-CAM heatmap and blend it with the
    original image using OpenCV.

    Parameters
    ----------
    original_rgb : (224, 224, 3) uint8 image in RGB colour space
    heatmap      : (224, 224) float32 array in [0, 1]
    alpha        : blending coefficient (0 = only image, 1 = only heatmap)

    Returns
    -------
    overlay_rgb : (224, 224, 3) uint8 blended image in RGB space
    """
    # Convert float heatmap -> uint8 [0, 255]
    heatmap_uint8 = (255 * heatmap).astype(np.uint8)

    # Apply JET colour map (blue = low activation, red = high activation)
    heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)  # BGR

    # OpenCV works in BGR; convert original image RGB -> BGR for blending
    original_bgr = cv2.cvtColor(original_rgb, cv2.COLOR_RGB2BGR)

    # Weighted blend: overlay = alpha * heatmap + (1 - alpha) * original
    blended_bgr = cv2.addWeighted(heatmap_color, alpha, original_bgr, 1 - alpha, 0)

    # Convert back to RGB for matplotlib display
    overlay_rgb = cv2.cvtColor(blended_bgr, cv2.COLOR_BGR2RGB)

    print("[OK] Heatmap overlaid onto original image")
    return overlay_rgb


# ─────────────────────────────────────────────
# Step 7 – Compute a dummy "risk score"
# ─────────────────────────────────────────────
def compute_risk_score(logits: torch.Tensor) -> float:
    """
    Produce a scalar risk score in (0, 1) by applying sigmoid to the
    maximum logit value.  This is intentionally simple / illustrative.
    """
    max_logit = logits.max()
    score = torch.sigmoid(max_logit).item()
    return score


# ─────────────────────────────────────────────
# Step 8 – Display results with matplotlib
# ─────────────────────────────────────────────
def display_results(
    original_rgb: np.ndarray,
    heatmap: np.ndarray,
    overlay_rgb: np.ndarray,
    risk_score: float,
    top_idx: int,
) -> None:
    """
    Render a three-panel figure:
        Left   – original image
        Middle – Grad-CAM heatmap (colourised)
        Right  – blended overlay with risk score annotation
    """
    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    fig.patch.set_facecolor("#1a1a2e")          # dark background for the figure

    panel_titles = ["Original Image", "Grad-CAM Heatmap", "Overlay + Risk Score"]
    images       = [original_rgb, heatmap, overlay_rgb]
    cmaps        = [None, "jet", None]          # heatmap panel uses JET colourmap

    for ax, title, img, cmap in zip(axes, panel_titles, images, cmaps):
        ax.imshow(img, cmap=cmap, vmin=0 if cmap else None, vmax=1 if cmap else None)
        ax.set_title(title, color="white", fontsize=13, fontweight="bold", pad=10)
        ax.axis("off")
        # Add a subtle coloured border around each panel
        for spine in ax.spines.values():
            spine.set_edgecolor("#e94560")
            spine.set_linewidth(2)

    # Annotate the overlay panel with the risk score
    axes[2].set_xlabel(
        f"Risk Score: {risk_score:.4f}   |   Top-1 Class: {top_idx}",
        color="#e94560",
        fontsize=11,
        labelpad=8,
    )

    # Colour bar beneath the heatmap panel
    sm = plt.cm.ScalarMappable(cmap="jet", norm=mcolors.Normalize(0, 1))
    sm.set_array([])
    cbar = fig.colorbar(sm, ax=axes[1], fraction=0.046, pad=0.04)
    cbar.ax.yaxis.set_tick_params(color="white")
    plt.setp(cbar.ax.yaxis.get_ticklabels(), color="white")
    cbar.set_label("Activation Intensity", color="white", fontsize=9)

    plt.suptitle(
        "EfficientNet-B0  |  Grad-CAM Visualisation",
        color="white",
        fontsize=15,
        fontweight="bold",
        y=1.02,
    )
    plt.tight_layout()
    plt.savefig("result.png")
    plt.close()
    print("[OK] Figure saved as result.png")


# ─────────────────────────────────────────────
# Entry point
# ─────────────────────────────────────────────
def main() -> None:
    args = parse_args()

    # ── Device selection (GPU if available, else CPU) ──────────────────────
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[i] Using device: {device}")

    # Step 1 – Model
    model = load_model(device)

    # Step 2 – Image
    original_rgb, tensor = load_image(args.image)

    # Step 3 – Inference (keep gradients on so GradCAM can backprop)
    logits, probs, top_idx = run_inference(model, tensor, device)

    # Step 4 – Grad-CAM heatmap for the predicted class
    heatmap = compute_gradcam(model, tensor, device, target_class=top_idx)

    # Step 5 – Overlay
    overlay_rgb = overlay_heatmap(original_rgb, heatmap, alpha=0.5)

    # Step 6 – Risk score
    risk_score = compute_risk_score(logits)
    print(f"[OK] Risk score (sigmoid of max logit): {risk_score:.4f}")

    # Step 7 – Display
    display_results(original_rgb, heatmap, overlay_rgb, risk_score, top_idx)


if __name__ == "__main__":
    main()