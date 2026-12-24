import UIKit
import WebKit
import Capacitor

// Runs before the remote website is available, covering the native launch gap.
@objc(StartupViewController)
final class StartupViewController: CAPBridgeViewController {
    private var startupOverlay: UIView?
    private var loadingObservation: NSKeyValueObservation?
    private var startupTimeout: DispatchWorkItem?

    override func viewDidLoad() {
        // Capacitor starts its navigation here. Keep its navigation delegate intact.
        super.viewDidLoad()
        showStartupOverlay()

        guard let webView = webView else {
            dismissStartupOverlay()
            return
        }

        loadingObservation = webView.observe(\.isLoading, options: [.initial, .new]) { [weak self] webView, _ in
            guard !webView.isLoading, webView.url != nil else { return }
            DispatchQueue.main.async { [weak self] in
                self?.dismissStartupOverlay()
            }
        }

        // A failed or stalled request must never leave an overlay blocking the app.
        let timeout = DispatchWorkItem { [weak self] in
            self?.dismissStartupOverlay()
        }
        startupTimeout = timeout
        DispatchQueue.main.asyncAfter(deadline: .now() + 20, execute: timeout)
    }

    private func showStartupOverlay() {
        let overlay = UIView()
        overlay.backgroundColor = UIColor(white: 10.0 / 255.0, alpha: 1)
        overlay.translatesAutoresizingMaskIntoConstraints = false
        overlay.isAccessibilityElement = true
        overlay.accessibilityLabel = "Loading Father's Heart Church"

        let logo = UIImageView(image: UIImage(named: "StartupLogo"))
        logo.contentMode = .scaleAspectFit
        logo.translatesAutoresizingMaskIntoConstraints = false
        overlay.addSubview(logo)

        let caption = UILabel()
        caption.text = "Loading…"
        caption.textColor = UIColor(white: 0.7, alpha: 1)
        caption.font = .preferredFont(forTextStyle: .subheadline)
        caption.adjustsFontForContentSizeCategory = true
        caption.translatesAutoresizingMaskIntoConstraints = false
        overlay.addSubview(caption)

        view.addSubview(overlay)
        NSLayoutConstraint.activate([
            overlay.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            overlay.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            overlay.topAnchor.constraint(equalTo: view.topAnchor),
            overlay.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            logo.widthAnchor.constraint(equalToConstant: 112),
            logo.heightAnchor.constraint(equalToConstant: 112),
            logo.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
            logo.centerYAnchor.constraint(equalTo: overlay.centerYAnchor),
            caption.topAnchor.constraint(equalTo: logo.bottomAnchor, constant: 28),
            caption.centerXAnchor.constraint(equalTo: overlay.centerXAnchor)
        ])
        startupOverlay = overlay

        if !UIAccessibility.isReduceMotionEnabled {
            logo.alpha = 0.65
            logo.transform = CGAffineTransform(scaleX: 0.96, y: 0.96)
            UIView.animate(withDuration: 0.9, delay: 0, options: [.autoreverse, .repeat, .allowUserInteraction]) {
                logo.alpha = 1
                logo.transform = CGAffineTransform(scaleX: 1.04, y: 1.04)
            }
        }
    }

    private func dismissStartupOverlay() {
        loadingObservation?.invalidate()
        loadingObservation = nil
        startupTimeout?.cancel()
        startupTimeout = nil
        guard let overlay = startupOverlay else { return }
        startupOverlay = nil
        UIView.animate(withDuration: UIAccessibility.isReduceMotionEnabled ? 0 : 0.2, animations: {
            overlay.alpha = 0
        }, completion: { _ in
            overlay.removeFromSuperview()
        })
    }

    deinit {
        loadingObservation?.invalidate()
        startupTimeout?.cancel()
    }
}
