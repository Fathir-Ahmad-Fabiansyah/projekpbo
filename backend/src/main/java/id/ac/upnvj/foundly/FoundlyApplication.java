package id.ac.upnvj.foundly;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FoundlyApplication {

	public static void main(String[] args) {
		SpringApplication.run(FoundlyApplication.class, args);
	}

}
