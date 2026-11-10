
package testing_platform;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class PlatformController {

    @GetMapping("/api/platform")
    public Map<String, Object> getPlatformInfo() {
        return Map.of(
                "projectName", "Enterprise Testing Platform",
                "status", "Running",
                "version", "1.0",
                "message", "Application is working successfully"
        );
    }
}
