import UIKit
import WebKit
import Capacitor

final class StartupViewController: CAPBridgeViewController {
    private var startupOverlay: UIView?
    private var retryTimer: Timer?

    override func viewDidLoad() {
        super.viewDidLoad()
        // Reuse the bundled launch layout while Capacitor navigates to the remote site.
        let storyboard = UIStoryboard(name: "LaunchScreen", bundle: .main)
        guard let overlay = storyboard.instantiateInitialViewController()?.view else { return }
        overlay.frame = view.bounds
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        overlay.isAccessibilityElement = true
        overlay.accessibilityLabel = "Loading Father's Heart Church"
        view.addSubview(overlay)
        startupOverlay = overlay
        if !UIAccessibility.isReduceMotionEnabled {
            overlay.subviews.last?.alpha = 0.65
            UIView.animate(withDuration: 1, delay: 0, options: [.autoreverse, .repeat, .allowUserInteraction]) {
                overlay.subviews.last?.alpha = 1
            }
        }
        scheduleRetry()
        checkForContent()
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        if let overlay = startupOverlay {
            view.bringSubviewToFront(overlay)
        }
    }

    // isLoading can be false for a blank document, or true long after first paint.
    private func checkForContent() {
        guard startupOverlay != nil, let webView = webView else { return }
        let script = """
        (() => {
          const root = document.querySelector('main') || document.body;
          if (!root || !root.getClientRects().length) return false;
          const cards = root.querySelector('.home-skeleton img:last-child');
          if (cards) return cards.complete && cards.naturalWidth > 0;
          return root.innerText.trim().length > 0;
        })()
        """
        webView.evaluateJavaScript(script) { [weak self] result, _ in
            guard let self = self, let overlay = self.startupOverlay else { return }
            if result as? Bool == true {
                self.retryTimer?.invalidate()
                self.startupOverlay = nil
                UIView.animate(withDuration: UIAccessibility.isReduceMotionEnabled ? 0 : 0.2) {
                    overlay.alpha = 0
                } completion: { _ in
                    overlay.removeFromSuperview()
                }
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { [weak self] in
                    self?.checkForContent()
                }
            }
        }
    }

    private func scheduleRetry() {
        retryTimer = Timer.scheduledTimer(withTimeInterval: 20, repeats: false) { [weak self] _ in
            guard let overlay = self?.startupOverlay else { return }
            overlay.isAccessibilityElement = false
            let button = UIButton(configuration: .filled())
            button.setTitle("Taking longer than expected. Try again", for: .normal)
            button.addTarget(self, action: #selector(StartupViewController.retry(_:)), for: .touchUpInside)
            button.translatesAutoresizingMaskIntoConstraints = false
            overlay.addSubview(button)
            NSLayoutConstraint.activate([
                button.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
                button.centerYAnchor.constraint(equalTo: overlay.centerYAnchor),
                button.widthAnchor.constraint(lessThanOrEqualTo: overlay.widthAnchor, constant: -36),
                button.heightAnchor.constraint(greaterThanOrEqualToConstant: 48)
            ])
        }
    }

    @objc private func retry(_ sender: UIButton) {
        sender.removeFromSuperview()
        startupOverlay?.isAccessibilityElement = true
        loadWebView()
        scheduleRetry()
    }
}
